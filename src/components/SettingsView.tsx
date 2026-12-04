import React, { useState, useEffect, useMemo } from 'react';
import { useDb } from '../context/DbContext';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import { applyThemeColors } from '../utils/theme';
import { formatDateBR } from '../utils/date';
import {
  Building,
  DollarSign,
  FileText,
  Sliders,
  User,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  CreditCard,
  ShieldCheck,
  Camera,
  Laptop,
  Smartphone,
  Globe,
  Trash2,
  LogOut,
  KeyRound,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  Building2,
  Save,
} from 'lucide-react';
import { toast } from './Toast';
import { PageHeader, ConfirmDialog } from './ui';
import { MotionReveal } from './ui/MotionPrimitives';
import { SubscriptionBillingView } from './subscription/SubscriptionBillingView';

export type SettingsTabId =
  | 'atelier'
  | 'financial'
  | 'documents'
  | 'system'
  | 'profile'
  | 'security'
  | 'subscription';

interface SettingsViewProps {
  onViewChange?: (view: string, params?: Record<string, any>) => void;
  initialTab?: SettingsTabId;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onViewChange,
  initialTab,
}) => {
  const {
    settings,
    updateSettings,
    user: dbUser,
    updateUser,
    resetSystem,
    currentTenant,
  } = useDb();
  const {
    user: authUser,
    updateProfile,
    activeSessions,
    revokeSession,
    revokeAllOtherSessions,
    changePassword,
  } = useAuth();
  const { permissions, hasPermission } = usePermissions();

  const effectiveUser = authUser || dbUser;
  const hasAuthContextUser = Boolean(authUser);
  const canManageSettings =
    !hasAuthContextUser || Boolean(settings?.firstSetup) || hasPermission('settings:manage');
  const canManageSubscription =
    !hasAuthContextUser || hasPermission('subscription:manage');

  const isTabAllowed = (tab: SettingsTabId): boolean => {
    if (tab === 'profile' || tab === 'security') return true;
    if (tab === 'subscription') return canManageSubscription;
    return canManageSettings;
  };

  const resolveInitialTab = (requested?: SettingsTabId): SettingsTabId => {
    if (requested && isTabAllowed(requested)) return requested;
    if (canManageSettings) return 'atelier';
    return 'profile';
  };

  const [activeTab, setActiveTab] = useState<SettingsTabId>(() =>
    resolveInitialTab(initialTab)
  );

  useEffect(() => {
    if (initialTab && isTabAllowed(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab, canManageSettings, canManageSubscription]);

  // --- 1. ATELIER STATE ---
  const [companyName, setCompanyName] = useState(
    settings.companyName || currentTenant?.name || ''
  );
  const [razaoSocial, setRazaoSocial] = useState(
    settings.razaoSocial || currentTenant?.razaoSocial || ''
  );
  const [cnpj, setCnpj] = useState(settings.cnpj || currentTenant?.document || '');
  const [inscricaoEstadual, setInscricaoEstadual] = useState(
    settings.inscricaoEstadual || ''
  );
  const [address, setAddress] = useState(
    settings.address || currentTenant?.address || ''
  );
  const [phone, setPhone] = useState(settings.phone || currentTenant?.phone || '');
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp || '');
  const [email, setEmail] = useState(settings.email || currentTenant?.email || '');
  const [website, setWebsite] = useState(settings.website || '');
  const [socialMedia, setSocialMedia] = useState(settings.socialMedia || '');
  const [logo, setLogo] = useState(settings.logo || currentTenant?.logo || '');
  const [favicon, setFavicon] = useState(
    settings.favicon || currentTenant?.favicon || ''
  );
  const [slogan, setSlogan] = useState(settings.slogan || 'Artesanato com Amor');
  const [phrases, setPhrases] = useState(
    settings.phrases || 'Artesanato com Amor'
  );
  const [institutionalPhoto, setInstitutionalPhoto] = useState(
    settings.institutionalPhoto || ''
  );
  const [nomeFantasia, setNomeFantasia] = useState(
    settings.nomeFantasia ||
      currentTenant?.nomeFantasia ||
      currentTenant?.name ||
      ''
  );
  const [primaryColor, setPrimaryColor] = useState(
    settings.primaryColor || currentTenant?.primaryColor || '#D4AF37'
  );

  // --- 2. FINANCIAL MOTOR STATE ---
  const [laborHourlyRate, setLaborHourlyRate] = useState(
    settings.laborHourlyRate || 0
  );
  const [indirectCosts, setIndirectCosts] = useState(
    settings.indirectCosts || 0
  );
  const [defaultMarginPercent, setDefaultMarginPercent] = useState(
    settings.defaultMarginPercent || 0
  );
  const [minMarginPercent, setMinMarginPercent] = useState(
    settings.minMarginPercent || 0
  );
  const [idealMarginPercent, setIdealMarginPercent] = useState(
    settings.idealMarginPercent || 0
  );
  const [taxPercent, setTaxPercent] = useState(settings.taxPercent || 0);
  const [commissionPercent, setCommissionPercent] = useState(
    settings.commissionPercent || 0
  );
  const [defaultDiscountPercent, setDefaultDiscountPercent] = useState(
    settings.defaultDiscountPercent || 0
  );

  // --- 3. DOCUMENTS STATE ---
  const [docLogo, setDocLogo] = useState(settings.docLogo || '');
  const [docHeader, setDocHeader] = useState(settings.docHeader || '');
  const [docFooter, setDocFooter] = useState(settings.docFooter || '');
  const [docFinalMessage, setDocFinalMessage] = useState(
    settings.docFinalMessage || ''
  );
  const [docSignature, setDocSignature] = useState(settings.docSignature || '');
  const [docNotes, setDocNotes] = useState(settings.docNotes || '');

  // --- 4. SYSTEM & ACCOUNT PREFERENCES STATE ---
  const [language, setLanguage] = useState(settings.language || 'pt-BR');
  const [currencyFormat, setCurrencyFormat] = useState(
    settings.currencyFormat || 'BRL'
  );
  const [dateFormat, setDateFormat] = useState(
    settings.dateFormat || 'DD/MM/YYYY'
  );
  const [autoNumberingPattern, setAutoNumberingPattern] = useState(
    settings.autoNumberingPattern || 'PED-YYYY-XXXX'
  );
  const [backupFrequency, setBackupFrequency] = useState(
    settings.backupFrequency || 'weekly'
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    settings.notificationsEnabled !== false
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // --- 5. PROFILE STATE ---
  const [profileName, setProfileName] = useState(effectiveUser?.name || '');
  const [profileEmail, setProfileEmail] = useState(effectiveUser?.email || '');
  const [profilePhone, setProfilePhone] = useState(effectiveUser?.phone || '');
  const [profileCompany, setProfileCompany] = useState(
    authUser?.companyName || settings.companyName || ''
  );
  const [profilePhoto, setProfilePhoto] = useState(
    effectiveUser?.photoUrl || ''
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // --- 6. SECURITY & AUTHENTICATION STATE ---
  const [currentPass, setCurrentPass] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loadingPass, setLoadingPass] = useState(false);
  const [twoFactor, setTwoFactor] = useState(Boolean(authUser?.twoFactorEnabled));

  // Re-sync local state if global settings or tenant changes
  useEffect(() => {
    if (settings) {
      setCompanyName(settings.companyName || currentTenant?.name || '');
      setRazaoSocial(settings.razaoSocial || currentTenant?.razaoSocial || '');
      setNomeFantasia(
        settings.nomeFantasia ||
          currentTenant?.nomeFantasia ||
          currentTenant?.name ||
          ''
      );
      setCnpj(settings.cnpj || currentTenant?.document || '');
      setInscricaoEstadual(settings.inscricaoEstadual || '');
      setAddress(settings.address || currentTenant?.address || '');
      setPhone(settings.phone || currentTenant?.phone || '');
      setWhatsapp(settings.whatsapp || '');
      setEmail(settings.email || currentTenant?.email || '');
      setWebsite(settings.website || '');
      setSocialMedia(settings.socialMedia || '');
      setLogo(settings.logo || currentTenant?.logo || '');
      setFavicon(settings.favicon || currentTenant?.favicon || '');
      setSlogan(settings.slogan || 'Artesanato com Amor');
      setPhrases(settings.phrases || 'Artesanato com Amor');
      setInstitutionalPhoto(settings.institutionalPhoto || '');
      setPrimaryColor(
        settings.primaryColor || currentTenant?.primaryColor || '#D4AF37'
      );

      setLaborHourlyRate(settings.laborHourlyRate || 0);
      setIndirectCosts(settings.indirectCosts || 0);
      setDefaultMarginPercent(settings.defaultMarginPercent || 0);
      setMinMarginPercent(settings.minMarginPercent || 0);
      setIdealMarginPercent(settings.idealMarginPercent || 0);
      setTaxPercent(settings.taxPercent || 0);
      setCommissionPercent(settings.commissionPercent || 0);
      setDefaultDiscountPercent(settings.defaultDiscountPercent || 0);

      setDocLogo(settings.docLogo || '');
      setDocHeader(settings.docHeader || '');
      setDocFooter(settings.docFooter || '');
      setDocFinalMessage(settings.docFinalMessage || '');
      setDocSignature(settings.docSignature || '');
      setDocNotes(settings.docNotes || '');

      setLanguage(settings.language || 'pt-BR');
      setCurrencyFormat(settings.currencyFormat || 'BRL');
      setDateFormat(settings.dateFormat || 'DD/MM/YYYY');
      setAutoNumberingPattern(
        settings.autoNumberingPattern || 'PED-YYYY-XXXX'
      );
      setBackupFrequency(settings.backupFrequency || 'weekly');
      setNotificationsEnabled(settings.notificationsEnabled !== false);
    }
  }, [settings, currentTenant]);

  useEffect(() => {
    const targetUser = authUser || dbUser;
    if (targetUser) {
      setProfileName(targetUser.name || '');
      setProfileEmail(targetUser.email || '');
      setProfilePhone(targetUser.phone || '');
      setProfilePhoto(targetUser.photoUrl || '');
    }
    if (authUser) {
      setProfileCompany(authUser.companyName || settings.companyName || '');
      setTwoFactor(Boolean(authUser.twoFactorEnabled));
    }
  }, [authUser, dbUser, settings.companyName]);

  const handleSaveAtelier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() && !nomeFantasia.trim()) {
      toast.error(
        'Configuração Obrigatória',
        'Por favor, preencha o Nome da Empresa ou o Nome Fantasia do Ateliê.'
      );
      return;
    }

    const finalCompanyName = companyName.trim() || nomeFantasia.trim();
    const finalNomeFantasia = nomeFantasia.trim() || companyName.trim();
    const finalLogo = logo.trim() || '📿';
    const finalFavicon = favicon.trim() || '📿';

    updateSettings({
      companyName: finalCompanyName,
      nomeFantasia: finalNomeFantasia,
      razaoSocial: razaoSocial.trim() || finalCompanyName,
      cnpj: cnpj.trim(),
      inscricaoEstadual: inscricaoEstadual.trim(),
      address: address.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      website: website.trim(),
      socialMedia: socialMedia.trim(),
      logo: finalLogo,
      favicon: finalFavicon,
      institutionalPhoto: institutionalPhoto.trim(),
      slogan: slogan.trim(),
      phrases: phrases.trim(),
      primaryColor,
      firstSetup: false,
    });
    toast.success(
      'Identidade Sincronizada!',
      'A identidade do seu ateliê foi atualizada com sucesso.'
    );
  };

  const handleSaveFinancial = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      laborHourlyRate,
      indirectCosts,
      defaultMarginPercent,
      minMarginPercent,
      idealMarginPercent,
      taxPercent,
      commissionPercent,
      defaultDiscountPercent,
    });
    toast.success(
      'Parâmetros Salvos!',
      'As regras do motor financeiro foram consolidadas com sucesso.'
    );
  };

  const handleSaveDocuments = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      docLogo,
      docHeader,
      docFooter,
      docFinalMessage,
      docSignature,
      docNotes,
    });
    toast.success(
      'Cabeçalhos Configurados!',
      'As variáveis dos documentos fiscais e recibos foram salvas.'
    );
  };

  const handleSaveSystem = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      language,
      currencyFormat,
      dateFormat,
      autoNumberingPattern,
      backupFrequency,
      notificationsEnabled,
    });
    toast.success(
      'Preferências Gravadas!',
      'Configurações de conta, idioma, numeração e backup persistidas.'
    );
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setProfilePhoto(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      if (authUser) {
        await updateProfile({
          name: profileName,
          email: profileEmail,
          phone: profilePhone,
          companyName: profileCompany,
          photoUrl: profilePhoto,
        });
      }
      if (dbUser) {
        updateUser(dbUser.id, {
          name: profileName,
          email: profileEmail,
          phone: profilePhone,
          photoUrl: profilePhoto,
        });
      }
      toast.success(
        'Perfil Atualizado!',
        'Seus dados pessoais e preferências do operador foram salvos.'
      );
    } catch {
      toast.error(
        'Erro',
        'Não foi possível salvar as alterações do perfil.'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNew = newPassword.trim();
    if (trimmedNew.length < 6) {
      toast.error(
        'Senha Inválida',
        'A nova senha deve ter pelo menos 6 caracteres.'
      );
      return;
    }
    if (trimmedNew !== confirmNewPassword.trim()) {
      toast.error(
        'Senhas Divergentes',
        'A confirmação da nova senha não coincide.'
      );
      return;
    }

    setLoadingPass(true);
    try {
      if (authUser) {
        const res = await changePassword(currentPass, trimmedNew);
        if (!res.success) {
          toast.error('Erro', res.message);
          return;
        }
        toast.success('Senha Alterada', res.message);
      } else if (dbUser) {
        updateUser(dbUser.id, { password: trimmedNew });
        toast.success('Senha Alterada', 'Sua senha de acesso foi atualizada.');
      }
      setCurrentPass('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch {
      toast.error('Erro', 'Ocorreu uma falha ao alterar a senha.');
    } finally {
      setLoadingPass(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    await revokeSession(sessionId);
    toast.success(
      'Sessão Encerrada',
      'O acesso naquele dispositivo foi revogado.'
    );
  };

  const handleRevokeAllOthers = async () => {
    await revokeAllOtherSessions();
    toast.success(
      'Dispositivos Desconectados',
      'Todas as outras sessões foram encerradas com sucesso.'
    );
  };

  const tabGroups = useMemo(() => {
    const groups: Array<{
      id: string;
      title: string;
      items: Array<{ id: SettingsTabId; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }>;
    }> = [];

    const accountItems: Array<{
      id: SettingsTabId;
      label: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
    }> = [
      { id: 'profile', label: 'Meu Perfil', icon: User },
      { id: 'security', label: 'Segurança & Sessões', icon: ShieldCheck },
    ];
    if (canManageSubscription) {
      accountItems.push({
        id: 'subscription',
        label: 'Assinatura & Plano',
        icon: CreditCard,
      });
    }

    const atelierItems: Array<{
      id: SettingsTabId;
      label: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
    }> = canManageSettings
      ? [
          { id: 'atelier', label: 'Dados do Ateliê', icon: Building },
          { id: 'financial', label: 'Motor Financeiro', icon: DollarSign },
          { id: 'documents', label: 'Documentos Emitidos', icon: FileText },
          { id: 'system', label: 'Preferências da Conta', icon: Sliders },
        ]
      : [];

    if (atelierItems.length > 0) {
      groups.push({
        id: 'atelier-group',
        title: 'Ateliê & Sistema',
        items: atelierItems,
      });
    }
    groups.push({
      id: 'account-group',
      title: 'Conta, Plano & Segurança',
      items: accountItems,
    });

    return groups;
  }, [canManageSettings, canManageSubscription]);

  const roleBadgeLabel =
    authUser?.roleLabel || dbUser?.role || 'Operador';

  return (
    <div className="space-y-6 select-none font-sans max-w-6xl mx-auto animate-slide-in-up">
      <PageHeader
        title="Configurações do Ateliê & Conta"
        description="Gerencie identidade do ateliê, perfil pessoal, segurança e autenticação, assinatura e preferências do sistema."
      />

      <MotionReveal delay={0.04} className="flex flex-col md:flex-row gap-5 sm:gap-6">
        {/* Internal Settings Navigation */}
        <aside className="w-full md:w-64 bg-white border border-slate-200/80 rounded-2xl p-1.5 md:p-4 flex flex-row md:flex-col overflow-x-auto md:overflow-visible no-scrollbar gap-1 md:space-y-4 shadow-xs shrink-0 h-fit">
          {tabGroups.map((group) => (
            <div
              key={group.id}
              className="flex flex-row md:flex-col gap-1 shrink-0"
            >
              <span className="hidden md:block px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                {group.title}
              </span>
              {group.items.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`whitespace-nowrap shrink-0 md:shrink md:w-full min-h-[38px] flex items-center gap-2 md:gap-3 px-3.5 md:px-3.5 py-2 md:py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                      active
                        ? 'bg-amber-500/12 text-amber-900 border border-amber-500/25 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <Icon
                      size={16}
                      className={`shrink-0 ${
                        active ? 'text-amber-600' : 'text-slate-400'
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Settings Tab Work Area Content */}
        <div className="flex-1 bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-6 shadow-xs min-w-0">
          {/* TAB 1: DADOS INSTITUCIONAIS DO ATELIÊ */}
          {activeTab === 'atelier' && canManageSettings && (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold tracking-tight text-base text-slate-900">
                    Configurações de Identidade do Ateliê
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Substitui as variáveis globais de cabeçalho, relatórios e recibos do sistema.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200/70 text-xs font-semibold text-amber-950 max-w-full">
                  <span
                    className="w-2 h-2 rounded-full ring-1 ring-amber-300 shrink-0"
                    style={{ backgroundColor: primaryColor || '#D4AF37' }}
                  />
                  <span>
                    Ateliê vinculado:{' '}
                    <strong className="font-bold text-amber-900">
                      {nomeFantasia || companyName || currentTenant?.name || 'Ateliê'}
                    </strong>
                  </span>
                  <span className="text-[10px] text-amber-700/80">
                    · Responsável: {effectiveUser?.name || 'Artesão'}
                  </span>
                </div>
              </div>

              <form
                onSubmit={handleSaveAtelier}
                className="space-y-4 text-xs font-semibold"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Nome da Empresa (Razão Social) *
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="Ex: Ateliê Sagrado Ltda"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Nome Fantasia do Ateliê *
                    </label>
                    <input
                      type="text"
                      required
                      value={nomeFantasia}
                      onChange={(e) => setNomeFantasia(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="Ex: Ateliê Sagrado"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      CNPJ do Ateliê
                    </label>
                    <input
                      type="text"
                      value={cnpj}
                      onChange={(e) => setCnpj(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="Ex: 00.000.000/0001-00"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Inscrição Estadual (IE)
                    </label>
                    <input
                      type="text"
                      value={inscricaoEstadual}
                      onChange={(e) => setInscricaoEstadual(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="Isento"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Endereço Comercial *
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="Rua, número, bairro, cidade - UF"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Telefone Principal *
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="(00) 00000-0000"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      WhatsApp Comercial
                    </label>
                    <input
                      type="text"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="(00) 00000-0000"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      E-mail para Orçamentos
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="exemplo@gmail.com"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Website do Ateliê
                    </label>
                    <input
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="https://www.ateliersagrado.com"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Logotipo (Emoji ou Link URL da Imagem) *
                    </label>
                    <input
                      type="text"
                      required
                      value={logo}
                      onChange={(e) => setLogo(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none text-center text-lg"
                      placeholder="Ex: 📿 ou https://link.com/logo.png"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Favicon (Emoji ou Link URL do Favicon) *
                    </label>
                    <input
                      type="text"
                      required
                      value={favicon}
                      onChange={(e) => setFavicon(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none text-center text-lg"
                      placeholder="Ex: 📿"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Foto Institucional (Link URL da Imagem)
                    </label>
                    <input
                      type="text"
                      value={institutionalPhoto}
                      onChange={(e) => setInstitutionalPhoto(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                      placeholder="https://... (URL da imagem institucional)"
                    />
                  </div>

                  <div className="sm:col-span-2 p-4 sm:p-5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-800">
                          Cor Principal, Identidade Visual & Tema dos PDFs *
                        </label>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Ao alterar a cor abaixo, botões, destaques, relatórios e arquivos PDF exportados assumem a nova paleta instantaneamente.
                        </p>
                      </div>
                      <span className="text-[10px] font-mono bg-amber-100 text-amber-900 font-bold px-2.5 py-1 rounded-lg shrink-0">
                        Sincronização Total
                      </span>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap gap-4 items-center">
                      <div className="flex gap-2.5 items-center shrink-0">
                        <input
                          type="color"
                          required
                          value={primaryColor}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPrimaryColor(val);
                            applyThemeColors(val);
                          }}
                          className="w-12 h-11 p-0.5 rounded-xl border border-slate-200 cursor-pointer shadow-xs"
                        />
                        <input
                          type="text"
                          required
                          value={primaryColor}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPrimaryColor(val);
                            if (/^#([0-9A-F]{3}){1,2}$/i.test(val)) {
                              applyThemeColors(val);
                            }
                          }}
                          className="w-28 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none font-mono text-center text-xs font-bold"
                          placeholder="#D4AF37"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 sm:border-l border-slate-200 sm:pl-4 w-full">
                        <span className="text-[10px] font-bold text-slate-400 uppercase w-full mb-1">
                          Paletas Prontas Recomendadas:
                        </span>
                        {[
                          { name: 'Ouro Imperial', color: '#D4AF37' },
                          { name: 'Âmbar Sacro', color: '#D4A039' },
                          { name: 'Bronze Nobre', color: '#8C6239' },
                          { name: 'Cobre Elegante', color: '#C86D51' },
                          { name: 'Terracota', color: '#B5563D' },
                          { name: 'Rubi Sacro', color: '#B91C1C' },
                          { name: 'Vinho Nobre', color: '#881337' },
                          { name: 'Rosa Delicado', color: '#EC4899' },
                          { name: 'Roxo Místico', color: '#8B5CF6' },
                          { name: 'Azul Real', color: '#2563EB' },
                          { name: 'Turquesa', color: '#0D9488' },
                          { name: 'Verde Esmeralda', color: '#10B981' },
                          { name: 'Grafite', color: '#334155' },
                        ].map((preset) => (
                          <button
                            key={preset.color}
                            type="button"
                            onClick={() => {
                              setPrimaryColor(preset.color);
                              applyThemeColors(preset.color);
                            }}
                            className={`h-7 px-2.5 rounded-lg text-[10px] font-bold text-white transition-all transform hover:scale-105 flex items-center gap-1 cursor-pointer relative shadow-xs ${
                              primaryColor.toUpperCase() ===
                              preset.color.toUpperCase()
                                ? 'ring-2 ring-slate-900 ring-offset-1 scale-105 font-black'
                                : 'opacity-90'
                            }`}
                            style={{ backgroundColor: preset.color }}
                            title={`${preset.name} (${preset.color})`}
                          >
                            {primaryColor.toUpperCase() ===
                              preset.color.toUpperCase() && (
                              <Check
                                size={11}
                                className="text-white drop-shadow-sm"
                              />
                            )}
                            <span>{preset.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Live Visual & PDF Theme Preview Box */}
                    <div className="p-3.5 bg-white border border-slate-200/80 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-700 flex items-center gap-1.5">
                          <Sparkles size={13} className="text-amber-500" />{' '}
                          Pré-visualização em Tempo Real (Sistema & PDFs)
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {primaryColor}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-150 flex flex-col justify-center gap-1.5">
                          <span className="text-[9px] font-bold text-slate-400 uppercase">
                            Botões & Ações
                          </span>
                          <button
                            type="button"
                            className="px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-xs"
                            style={{ backgroundColor: primaryColor }}
                          >
                            Confirmar Pedido
                          </button>
                        </div>

                        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-150 flex flex-col justify-center gap-1.5">
                          <span className="text-[9px] font-bold text-slate-400 uppercase">
                            Badges & Destaques
                          </span>
                          <div>
                            <span
                              className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold"
                              style={{
                                backgroundColor: `${primaryColor}20`,
                                color: primaryColor,
                                border: `1px solid ${primaryColor}40`,
                              }}
                            >
                              Status: Aprovado
                            </span>
                          </div>
                        </div>

                        <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-150 flex flex-col justify-center gap-1.5">
                          <span className="text-[9px] font-bold text-slate-400 uppercase">
                            Cabeçalho PDF
                          </span>
                          <div
                            className="p-1.5 rounded text-[10px] font-bold text-white text-center shadow-2xs"
                            style={{ backgroundColor: primaryColor }}
                          >
                            ORÇAMENTO / PEDIDO
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Slogan / Frase Padrão (Ex: Artesanato com Amor)
                    </label>
                    <input
                      type="text"
                      value={slogan}
                      onChange={(e) => setSlogan(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Frases Institucionais Editáveis (Pé de Impressão)
                    </label>
                    <input
                      type="text"
                      value={phrases}
                      onChange={(e) => setPhrases(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none italic"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                  >
                    Salvar Dados do Ateliê
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: PARÂMETROS DO MOTOR FINANCEIRO */}
          {activeTab === 'financial' && canManageSettings && (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold tracking-tight text-base text-slate-900">
                  Motor de Precificação & Finanças
                </h3>
                <p className="text-[11px] text-slate-500">
                  Parâmetros centrais para cálculo de custos operacionais, impostos e rentabilidade ideal.
                </p>
              </div>

              <form
                onSubmit={handleSaveFinancial}
                className="space-y-4 text-xs font-semibold"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Valor da Hora do Artesão (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={laborHourlyRate}
                      onChange={(e) => setLaborHourlyRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-850"
                    />
                    <span className="text-[10px] text-slate-400 font-normal mt-1 block">
                      Base para o cálculo de mão de obra direta.
                    </span>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Custos Indiretos Fixos Padrão (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={indirectCosts}
                      onChange={(e) => setIndirectCosts(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-850"
                    />
                    <span className="text-[10px] text-slate-400 font-normal mt-1 block">
                      Apoio a despesas com energia, cola, embalagens secundárias.
                    </span>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Margem de Lucro Padrão (%)
                    </label>
                    <input
                      type="number"
                      value={defaultMarginPercent}
                      onChange={(e) =>
                        setDefaultMarginPercent(Number(e.target.value))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Margem Mínima Aceitável (%)
                    </label>
                    <input
                      type="number"
                      value={minMarginPercent}
                      onChange={(e) =>
                        setMinMarginPercent(Number(e.target.value))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Margem Ideal Almejada (%)
                    </label>
                    <input
                      type="number"
                      value={idealMarginPercent}
                      onChange={(e) =>
                        setIdealMarginPercent(Number(e.target.value))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Percentual de Impostos Médio (%)
                    </label>
                    <input
                      type="number"
                      value={taxPercent}
                      onChange={(e) => setTaxPercent(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Comissão Comercial de Vendedores (%)
                    </label>
                    <input
                      type="number"
                      value={commissionPercent}
                      onChange={(e) =>
                        setCommissionPercent(Number(e.target.value))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Desconto Padrão Autorizado (%)
                    </label>
                    <input
                      type="number"
                      value={defaultDiscountPercent}
                      onChange={(e) =>
                        setDefaultDiscountPercent(Number(e.target.value))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                  >
                    Salvar Margens e Custos
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: DOCUMENTOS EMITIDOS */}
          {activeTab === 'documents' && canManageSettings && (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold tracking-tight text-base text-slate-900">
                  Customização de Documentos & Recibos
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure o cabeçalho e rodapé exibidos em orçamentos, termos de garantia e PDFs gerados para clientes.
                </p>
              </div>

              <form
                onSubmit={handleSaveDocuments}
                className="space-y-4 text-xs font-semibold"
              >
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Logotipo Opcional do Documento (Emoji ou URL)
                    </label>
                    <input
                      type="text"
                      value={docLogo}
                      onChange={(e) => setDocLogo(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Título do Cabeçalho Comercial
                    </label>
                    <input
                      type="text"
                      value={docHeader}
                      onChange={(e) => setDocHeader(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Mensagem Final de Encerramento (Ex: bênçãos para o seu lar)
                    </label>
                    <input
                      type="text"
                      value={docFinalMessage}
                      onChange={(e) => setDocFinalMessage(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Assinatura Padrão de Encerramento
                    </label>
                    <input
                      type="text"
                      value={docSignature}
                      onChange={(e) => setDocSignature(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Garantia / Notas e Termos
                    </label>
                    <textarea
                      rows={2}
                      value={docNotes}
                      onChange={(e) => setDocNotes(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none font-sans font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Rodapé Padrão de Agradecimento
                    </label>
                    <input
                      type="text"
                      value={docFooter}
                      onChange={(e) => setDocFooter(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                  >
                    Gravar Textos e Cláusulas
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: PREFERÊNCIAS DA CONTA & SISTEMA */}
          {activeTab === 'system' && canManageSettings && (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold tracking-tight text-base text-slate-900">
                  Preferências & Configurações da Conta e Sistema
                </h3>
                <p className="text-[11px] text-slate-500">
                  Controles de moeda, formato de data, alertas automáticos, idioma e rotinas de backups.
                </p>
              </div>

              <form
                onSubmit={handleSaveSystem}
                className="space-y-4 text-xs font-semibold"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Padrão Monetário / Moeda
                    </label>
                    <select
                      value={currencyFormat}
                      onChange={(e) => setCurrencyFormat(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    >
                      <option value="BRL">Real Brasileiro (R$)</option>
                      <option value="USD">Dólar Americano (US$)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Formatos de Data
                    </label>
                    <select
                      value={dateFormat}
                      onChange={(e) => setDateFormat(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Modelo de Numeração de Pedidos
                    </label>
                    <input
                      type="text"
                      value={autoNumberingPattern}
                      onChange={(e) => setAutoNumberingPattern(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                    />
                    <span className="text-[10px] text-slate-400 font-normal mt-1 block">
                      Sequencial ex: PED-2026-0001
                    </span>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Rotinas de Segurança (Backup)
                    </label>
                    <select
                      value={backupFrequency}
                      onChange={(e) =>
                        setBackupFrequency(e.target.value as any)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    >
                      <option value="daily">Backup Diário Automático</option>
                      <option value="weekly">
                        Backup Semanal (Recomendado)
                      </option>
                      <option value="monthly">Backup Mensal</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Idioma Padrão
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    >
                      <option value="pt-BR">Português (Brasil)</option>
                      <option value="en-US">English (US)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      Alertas de Sistema
                    </label>
                    <select
                      value={notificationsEnabled ? 'yes' : 'no'}
                      onChange={(e) =>
                        setNotificationsEnabled(e.target.value === 'yes')
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    >
                      <option value="yes">
                        Habilitar Sons e Notificações Flutuantes
                      </option>
                      <option value="no">
                        Silenciar Todas as Notificações
                      </option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(true)}
                    className="w-full sm:w-auto min-h-[42px] px-4 py-2 border border-red-200 hover:bg-red-50 text-red-600 font-bold rounded-xl cursor-pointer transition-all text-xs"
                  >
                    Resetar Todo o Sistema
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                  >
                    Gravar Definições
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: MEU PERFIL (DADOS & PERSONALIZAÇÃO) */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold tracking-tight text-base text-slate-900">
                    Dados & Personalização do Perfil
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Suas informações de operador, foto de identificação e rastreabilidade no sistema.
                  </p>
                </div>
                {authUser?.createdAt && (
                  <span className="text-[11px] text-slate-400 font-mono">
                    Membro desde {formatDateBR(authUser.createdAt, 'Hoje')}
                  </span>
                )}
              </div>

              <form
                onSubmit={handleSaveProfile}
                className="space-y-5 text-xs font-semibold"
              >
                {/* Avatar & Identity Header */}
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div className="relative group shrink-0">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-500/25 bg-slate-900 text-amber-400 font-bold text-2xl flex items-center justify-center shadow-xs">
                      {profilePhoto ? (
                        <img
                          src={profilePhoto}
                          alt={profileName || 'Avatar'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>
                          {(profileName || 'A').charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <label
                      className="absolute -bottom-1.5 -right-1.5 p-2 bg-slate-900 text-amber-400 rounded-xl cursor-pointer shadow-md hover:bg-slate-800 transition-all"
                      title="Enviar foto do dispositivo"
                    >
                      <Camera size={14} />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarSelect}
                      />
                    </label>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
                    <h4 className="font-bold tracking-tight text-sm text-slate-900 truncate">
                      {profileName || 'Nome Completo'}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-normal truncate">
                      {profileEmail}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] text-amber-800">
                      <span className="font-bold">{roleBadgeLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                      <User size={12} className="text-amber-600" /> Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                      <Mail size={12} className="text-amber-600" /> E-mail de Trabalho *
                    </label>
                    <input
                      type="email"
                      required
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                      <Phone size={12} className="text-amber-600" /> Telefone / WhatsApp
                    </label>
                    <input
                      type="text"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="(11) 99999-8888"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                      <Building2 size={12} className="text-amber-600" /> Empresa / Ateliê Vinculado
                    </label>
                    <input
                      type="text"
                      value={profileCompany}
                      onChange={(e) => setProfileCompany(e.target.value)}
                      placeholder="Ex: Ateliê Sagrado"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">
                      URL da Imagem de Perfil (Opcional)
                    </label>
                    <input
                      type="text"
                      value={profilePhoto}
                      onChange={(e) => setProfilePhoto(e.target.value)}
                      placeholder="https://... ou use o ícone de câmera acima"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:bg-white"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md cursor-pointer transition-all active:scale-95 inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Save size={15} />
                    <span>
                      {isSavingProfile ? 'Salvando...' : 'Salvar Dados do Perfil'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 6: SEGURANÇA, SESSÕES, 2FA & PERMISSÕES */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3.5">
                <h3 className="font-bold tracking-tight text-base text-slate-900">
                  Segurança, Autenticação & Permissões
                </h3>
                <p className="text-[11px] text-slate-500">
                  Altere sua senha de acesso, gerencie proteção em duas etapas (2FA), sessões conectadas e permissões do perfil.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Change Password Box */}
                <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-slate-50/40 space-y-4">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2.5 border-b border-slate-200/70">
                    <KeyRound size={16} className="text-amber-600" />
                    Alterar Senha de Acesso
                  </h4>

                  <form onSubmit={handlePasswordSubmit} className="space-y-3 text-xs">
                    {authUser && (
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                          Senha Atual
                        </label>
                        <input
                          type={showPass ? 'text' : 'password'}
                          value={currentPass}
                          onChange={(e) => setCurrentPass(e.target.value)}
                          placeholder="Sua senha atual"
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Nova Senha Secreta
                      </label>
                      <div className="relative">
                        <input
                          type={showPass ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          required
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 bg-white text-slate-900 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(!showPass)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                          aria-label={showPass ? 'Ocultar senhas' : 'Mostrar senhas'}
                        >
                          {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Confirmar Nova Senha
                      </label>
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Repita a nova senha"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 font-mono"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loadingPass}
                      className="w-full min-h-[42px] py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-sm text-xs transition-all cursor-pointer mt-1 disabled:opacity-60"
                    >
                      {loadingPass ? 'Atualizando...' : 'Atualizar Senha de Acesso'}
                    </button>
                  </form>

                  {/* 2FA Toggle Card */}
                  <div className="pt-3 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <ShieldCheck size={15} className="text-amber-600" />
                        Autenticação em Duas Etapas (2FA)
                      </h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Exija confirmação adicional ao acessar o sistema.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setTwoFactor((prev) => {
                          const next = !prev;
                          toast.success(
                            'Configuração 2FA',
                            next
                              ? '2FA Ativado com Sucesso!'
                              : '2FA Desativado.'
                          );
                          return next;
                        });
                      }}
                      className={`w-full sm:w-auto min-h-[38px] px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                        twoFactor
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {twoFactor ? 'Ativado' : 'Ativar 2FA'}
                    </button>
                  </div>
                </div>

                {/* Active Sessions Box */}
                <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Laptop size={16} className="text-amber-600 shrink-0" />
                          Sessões & Dispositivos Conectados
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Aparelhos com sessão ativa no ERP.
                        </p>
                      </div>

                      {activeSessions.length > 1 && (
                        <button
                          type="button"
                          onClick={handleRevokeAllOthers}
                          className="min-h-[36px] self-start sm:self-auto px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                        >
                          <LogOut size={13} />
                          <span>Desconectar Outros</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {activeSessions.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4 text-center">
                          Apenas a sessão atual deste navegador está conectada.
                        </p>
                      ) : (
                        activeSessions.map((sess) => (
                          <div
                            key={sess.id}
                            className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 text-xs erp-card-hover ${
                              sess.isCurrent
                                ? 'bg-amber-50/60 border-amber-200'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 mt-0.5 text-slate-700">
                                {sess.device.includes('Smartphone') ? (
                                  <Smartphone size={16} />
                                ) : (
                                  <Laptop size={16} />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-slate-900 truncate">
                                    {sess.device}
                                  </span>
                                  {sess.isCurrent && (
                                    <span className="text-[10px] font-bold text-amber-800 shrink-0">
                                      · Este Dispositivo
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-500 text-[11px] mt-0.5 flex items-center gap-1">
                                  <Globe
                                    size={11}
                                    className="text-slate-400 shrink-0"
                                  />{' '}
                                  {sess.ipAddress}
                                </p>
                                <p className="text-slate-400 text-[10px] mt-0.5 font-mono tabular-nums">
                                  Último acesso:{' '}
                                  {new Date(sess.updatedAt).toLocaleString(
                                    'pt-BR'
                                  )}
                                </p>
                              </div>
                            </div>

                            {!sess.isCurrent && (
                              <button
                                type="button"
                                onClick={() => handleRevokeSession(sess.id)}
                                title="Encerrar esta sessão"
                                className="w-9 h-9 flex items-center justify-center hover:bg-rose-100 rounded-xl text-rose-600 transition-all cursor-pointer shrink-0"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Se não reconhecer alguma conexão recente, encerre a sessão imediatamente e altere sua senha.
                  </p>
                </div>
              </div>

              {/* RBAC Permissions Matrix */}
              {Object.keys(permissions).length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <Lock size={14} className="text-amber-600" />
                      Permissões de Acesso por Módulo (RBAC)
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      Perfil: <strong className="text-slate-800">{roleBadgeLabel}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {Object.entries(permissions).map(([key, enabled]) => (
                      <div
                        key={key}
                        className={`px-3 py-2.5 rounded-xl border text-xs flex items-center justify-between ${
                          enabled
                            ? 'bg-emerald-50/40 border-emerald-200/80 text-emerald-950 font-medium'
                            : 'bg-slate-50 border-slate-200 text-slate-400 opacity-65'
                        }`}
                      >
                        <span className="font-mono text-[11px] font-bold truncate mr-2">
                          {key}
                        </span>
                        {enabled ? (
                          <CheckCircle2
                            size={15}
                            className="text-emerald-600 shrink-0"
                          />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 shrink-0">
                            Restrito
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: ASSINATURA & PLANO */}
          {activeTab === 'subscription' && canManageSubscription && (
            <SubscriptionBillingView onNavigate={onViewChange} />
          )}
        </div>
      </MotionReveal>

      <ConfirmDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={() => {
          setShowResetConfirm(false);
          resetSystem();
        }}
        title="Resetar Todo o Sistema?"
        description="Atenção: isso irá apagar todos os registros de clientes, vendas, estoque, transações financeiras e redefinir o sistema ao estado inicial de primeiro acesso. Deseja continuar?"
        confirmText="Sim, Resetar Sistema"
        cancelText="Cancelar"
        variant="danger"
      />
    </div>
  );
};
