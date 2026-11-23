'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { 
  UserAccount, 
  AuthSession, 
  UserSubscription, 
  Plan, 
  ResourcePermission, 
  UserRole, 
  PlanId, 
  BillingCycle, 
  AuthCredentials, 
  RegisterData, 
  SubscriptionUsage,
  BillingInvoice,
  PaymentMethod
} from '../domain/types/auth';
import { createAuthRepository } from '../infrastructure/repositories';
import { LocalUserRepository } from '../infrastructure/repositories/LocalUserRepository';
import { LocalSessionRepository } from '../infrastructure/repositories/LocalSessionRepository';
import { LocalSubscriptionRepository } from '../infrastructure/repositories/LocalSubscriptionRepository';
import { LocalPermissionRepository } from '../infrastructure/repositories/LocalPermissionRepository';
import { LocalBillingRepository } from '../infrastructure/repositories/LocalBillingRepository';
import { LocalNotificationRepository } from '../infrastructure/repositories/LocalNotificationRepository';
import { LocalFeatureFlagRepository } from '../infrastructure/repositories/LocalFeatureFlagRepository';
import { PLANS_SEED } from '../infrastructure/repositories/MockPlans';
import { AppNotificationItem } from '../domain/repositories/INotificationRepository';

interface AuthContextType {
  user: UserAccount | null;
  session: AuthSession | null;
  subscription: UserSubscription | null;
  currentPlan: Plan | null;
  availablePlans: Plan[];
  permissions: Record<ResourcePermission, boolean>;
  notifications: AppNotificationItem[];
  activeSessions: AuthSession[];
  invoices: BillingInvoice[];
  paymentMethods: PaymentMethod[];
  loading: boolean;
  
  // Auth Operations
  login: (credentials: AuthCredentials) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  recoverPassword: (email: string) => Promise<{ success: boolean; message: string }>;
  resetPassword: (token: string, newPass: string) => Promise<{ success: boolean; message: string }>;
  changePassword: (currentPass: string, newPass: string) => Promise<{ success: boolean; message: string }>;
  confirmEmail: (code: string) => Promise<{ success: boolean; message: string }>;
  resendVerificationEmail: (email: string) => Promise<{ success: boolean; message: string }>;
  
  // User Management
  updateProfile: (data: Partial<UserAccount>) => Promise<UserAccount>;
  
  // Subscription Operations
  upgradePlan: (planId: PlanId, cycle: BillingCycle) => Promise<UserSubscription>;
  downgradePlan: (planId: PlanId, cycle: BillingCycle) => Promise<UserSubscription>;
  cancelSubscription: () => Promise<UserSubscription>;
  reactivateSubscription: () => Promise<UserSubscription>;
  renewSubscription: (cycle?: BillingCycle) => Promise<UserSubscription>;
  simulateStatus: (status: 'active' | 'expired') => Promise<UserSubscription>;
  checkLimit: (resourceKey: keyof SubscriptionUsage, amountToAdd?: number) => Promise<{ allowed: boolean; current: number; max: number; message?: string }>;
  recordUsageDelta: (delta: Partial<SubscriptionUsage>) => Promise<void>;
  addPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => Promise<PaymentMethod>;
  removePaymentMethod: (methodId: string) => Promise<void>;
  setDefaultPaymentMethod: (methodId: string) => Promise<void>;

  // Session Management
  revokeSession: (sessionId: string) => Promise<void>;
  revokeAllOtherSessions: () => Promise<void>;

  // Permissions & Features
  hasPermission: (permission: ResourcePermission) => boolean;
  hasRole: (roles: UserRole | UserRole[]) => boolean;
  canAccessModule: (moduleId: string) => boolean;
  isFeatureEnabled: (key: string) => Promise<boolean>;

  // Notifications
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;

  // Refresh
  refreshData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Instantiate Repositories (Automatically switches to SupabaseAuthRepository when configured)
const authRepo = createAuthRepository();
const userRepo = new LocalUserRepository();
const sessionRepo = new LocalSessionRepository();
const subRepo = new LocalSubscriptionRepository();
const permRepo = new LocalPermissionRepository();
const billingRepo = new LocalBillingRepository();
const notifRepo = new LocalNotificationRepository();
const featureRepo = new LocalFeatureFlagRepository();

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(PLANS_SEED[0]);
  const [availablePlans, setAvailablePlans] = useState<Plan[]>(PLANS_SEED);
  const [permissions, setPermissions] = useState<Record<ResourcePermission, boolean>>({} as Record<ResourcePermission, boolean>);
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  const [activeSessions, setActiveSessions] = useState<AuthSession[]>([]);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadUserData = useCallback(async (currUser: UserAccount) => {
    try {
      const [sub, perms, plans, notifs, sessList, invs, pms] = await Promise.all([
        subRepo.getUserSubscription(currUser.id),
        permRepo.getUserPermissions(currUser),
        subRepo.getAvailablePlans(),
        notifRepo.getNotifications(currUser.id),
        sessionRepo.getActiveSessions(currUser.id),
        billingRepo.getInvoices(currUser.id),
        billingRepo.getPaymentMethods(currUser.id)
      ]);

      const plan = plans.find(p => p.id === sub.planId) || plans[0];

      setSubscription(sub);
      setPermissions(perms);
      setAvailablePlans(plans);
      setCurrentPlan(plan);
      setNotifications(notifs);
      setActiveSessions(sessList);
      setInvoices(invs);
      setPaymentMethods(pms);
    } catch (err) {
      console.error('Erro ao carregar dados do usuário:', err);
    }
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const currSession = await authRepo.getCurrentSession();
      if (currSession) {
        const currUser = await authRepo.getCurrentUser();
        if (currUser) {
          setUser(currUser);
          setSession(currSession);
          await loadUserData(currUser);
          return;
        }
      }

      // Auto-recovery: if as_user exists in localStorage, restore active session seamlessly
      const storedUser = localStorage.getItem('as_user');
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          if (parsed && (parsed.email || parsed.id)) {
            const allUsers = await userRepo.getAll();
            const userAccount = allUsers.find(u => u.email === parsed.email || u.id === parsed.id) || allUsers[0];
            if (userAccount) {
              const newSess = await sessionRepo.createSession(userAccount.id);
              setUser(userAccount);
              setSession(newSess);
              await loadUserData(userAccount);
              return;
            }
          }
        } catch {
          // fallback to null
        }
      }

      setUser(null);
      setSession(null);
    } catch (err) {
      console.error('Erro ao inicializar sessão:', err);
    } finally {
      setLoading(false);
    }
  }, [loadUserData]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const login = async (credentials: AuthCredentials) => {
    setLoading(true);
    try {
      const res = await authRepo.login(credentials);
      if (res.success && res.user && res.session) {
        setUser(res.user);
        setSession(res.session);
        await loadUserData(res.user);
        return { success: true };
      }
      return { success: false, error: res.error || 'Erro ao realizar login' };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const res = await authRepo.loginWithGoogle();
      if (res.success && res.user && res.session) {
        setUser(res.user);
        setSession(res.session);
        await loadUserData(res.user);
        return { success: true };
      }
      return { success: false, error: res.error || 'Erro no login com Google' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: RegisterData) => {
    setLoading(true);
    try {
      const res = await authRepo.register(data);
      if (res.success && res.user && res.session) {
        setUser(res.user);
        setSession(res.session);
        await loadUserData(res.user);
        return { success: true };
      }
      return { success: false, error: res.error || 'Erro ao criar conta' };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authRepo.logout(session?.id);
      setUser(null);
      setSession(null);
      setSubscription(null);
      setCurrentPlan(null);
    } finally {
      setLoading(false);
    }
  };

  const recoverPassword = async (email: string) => {
    return authRepo.recoverPassword(email);
  };

  const resetPassword = async (token: string, newPass: string) => {
    return authRepo.resetPassword(token, newPass);
  };

  const changePassword = async (currentPass: string, newPass: string) => {
    if (!user) return { success: false, message: 'Usuário não autenticado' };
    return authRepo.changePassword(user.id, currentPass, newPass);
  };

  const confirmEmail = async (code: string) => {
    return authRepo.confirmEmail(code);
  };

  const resendVerificationEmail = async (email: string) => {
    return authRepo.resendVerificationEmail(email);
  };

  const updateProfile = async (data: Partial<UserAccount>) => {
    if (!user) throw new Error('Usuário não autenticado');
    const updated = await userRepo.updateProfile(user.id, data);
    setUser(updated);
    return updated;
  };

  const upgradePlan = async (planId: PlanId, cycle: BillingCycle) => {
    if (!user) throw new Error('Usuário não autenticado');
    const updatedSub = await subRepo.upgradePlan(user.id, planId, cycle);
    const plans = await subRepo.getAvailablePlans();
    const plan = plans.find(p => p.id === planId) || null;
    setSubscription(updatedSub);
    setCurrentPlan(plan);
    return updatedSub;
  };

  const downgradePlan = async (planId: PlanId, cycle: BillingCycle) => {
    return upgradePlan(planId, cycle);
  };

  const cancelSubscription = async () => {
    if (!user) throw new Error('Usuário não autenticado');
    const updated = await subRepo.cancelSubscription(user.id);
    setSubscription(updated);
    return updated;
  };

  const reactivateSubscription = async () => {
    if (!user) throw new Error('Usuário não autenticado');
    const updated = await subRepo.reactivateSubscription(user.id);
    setSubscription(updated);
    return updated;
  };

  const renewSubscription = async (cycle?: BillingCycle) => {
    if (!user) throw new Error('Usuário não autenticado');
    const updated = await subRepo.renewSubscription(user.id, cycle);
    setSubscription(updated);
    return updated;
  };

  const simulateStatus = async (status: 'active' | 'expired') => {
    if (!user) throw new Error('Usuário não autenticado');
    const updated = await subRepo.simulateStatus(user.id, status);
    setSubscription(updated);
    return updated;
  };

  const checkLimit = async (resourceKey: keyof SubscriptionUsage, amountToAdd = 1) => {
    return { allowed: true, current: 0, max: 999999 };
  };

  const recordUsageDelta = async (delta: Partial<SubscriptionUsage>) => {
    if (!user) return;
    const newUsage = await subRepo.recordUsage(user.id, delta);
    setSubscription(prev => prev ? { ...prev, usage: newUsage } : null);
  };

  const addPaymentMethod = async (method: Omit<PaymentMethod, 'id'>) => {
    if (!user) throw new Error('Usuário não autenticado');
    const newPm = await billingRepo.addPaymentMethod(user.id, method);
    const updated = await billingRepo.getPaymentMethods(user.id);
    setPaymentMethods(updated);
    return newPm;
  };

  const removePaymentMethod = async (methodId: string) => {
    if (!user) return;
    await billingRepo.removePaymentMethod(user.id, methodId);
    const updated = await billingRepo.getPaymentMethods(user.id);
    setPaymentMethods(updated);
  };

  const setDefaultPaymentMethod = async (methodId: string) => {
    if (!user) return;
    await billingRepo.setDefaultPaymentMethod(user.id, methodId);
    const updated = await billingRepo.getPaymentMethods(user.id);
    setPaymentMethods(updated);
  };

  const revokeSession = async (sessionId: string) => {
    await sessionRepo.revokeSession(sessionId);
    if (user) {
      const sessList = await sessionRepo.getActiveSessions(user.id);
      setActiveSessions(sessList);
    }
  };

  const revokeAllOtherSessions = async () => {
    if (user && session) {
      await sessionRepo.revokeAllOtherSessions(user.id, session.id);
      const sessList = await sessionRepo.getActiveSessions(user.id);
      setActiveSessions(sessList);
    }
  };

  const hasPermission = (permission: ResourcePermission): boolean => {
    return true; // Acesso integral e irrestrito
  };

  const hasRole = (roles: UserRole | UserRole[]): boolean => {
    return true; // Acesso integral e irrestrito
  };

  const canAccessModule = (moduleId: string): boolean => {
    return true; // Acesso integral e irrestrito
  };

  const isFeatureEnabled = async (key: string): Promise<boolean> => {
    return featureRepo.isFeatureEnabled(key, user?.role, subscription?.planId);
  };

  const markNotificationAsRead = async (id: string) => {
    if (!user) return;
    await notifRepo.markAsRead(user.id, id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsAsRead = async () => {
    if (!user) return;
    await notifRepo.markAllAsRead(user.id);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const authContextValue = useMemo<AuthContextType>(() => ({
    user,
    session,
    subscription,
    currentPlan,
    availablePlans,
    permissions,
    notifications,
    activeSessions,
    invoices,
    paymentMethods,
    loading,
    login,
    loginWithGoogle,
    register,
    logout,
    recoverPassword,
    resetPassword,
    changePassword,
    confirmEmail,
    resendVerificationEmail,
    updateProfile,
    upgradePlan,
    downgradePlan,
    cancelSubscription,
    reactivateSubscription,
    renewSubscription,
    simulateStatus,
    checkLimit,
    recordUsageDelta,
    addPaymentMethod,
    removePaymentMethod,
    setDefaultPaymentMethod,
    revokeSession,
    revokeAllOtherSessions,
    hasPermission,
    hasRole,
    canAccessModule,
    isFeatureEnabled,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    refreshData
  }), [
    user,
    session,
    subscription,
    currentPlan,
    availablePlans,
    permissions,
    notifications,
    activeSessions,
    invoices,
    paymentMethods,
    loading,
    login,
    loginWithGoogle,
    register,
    logout,
    recoverPassword,
    resetPassword,
    changePassword,
    confirmEmail,
    resendVerificationEmail,
    updateProfile,
    upgradePlan,
    downgradePlan,
    cancelSubscription,
    reactivateSubscription,
    renewSubscription,
    simulateStatus,
    checkLimit,
    recordUsageDelta,
    addPaymentMethod,
    removePaymentMethod,
    setDefaultPaymentMethod,
    revokeSession,
    revokeAllOtherSessions,
    hasPermission,
    hasRole,
    canAccessModule,
    isFeatureEnabled,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    refreshData
  ]);

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext deve ser usado dentro de um AuthProvider');
  }
  return context;
};
