import React, { useState, useEffect } from 'react';
import { useDb } from '../context/DbContext';
import { useAuth } from '../hooks/useAuth';
import { useSubscription } from '../hooks/useSubscription';
import {
  Menu,
  Home,
  Bell,
  LogOut,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Sparkles,
} from 'lucide-react';
import { CommandPalette } from './CommandPalette';

interface HeaderProps {
  onMenuToggle: () => void;
  currentView: string;
  onViewChange: (view: string, params?: Record<string, any>) => void;
  onQuickAction?: (actionType: 'order' | 'client' | 'product' | 'quote') => void;
}

export const Header: React.FC<HeaderProps> = ({
  onMenuToggle,
  currentView,
  onViewChange,
}) => {
  const {
    notifications,
    toggleNotificationRead,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotification,
    clearAllNotifications,
    settings,
    logout: dbLogout,
  } = useDb();
  const { logout: authLogout } = useAuth();
  const { isExpired } = useSubscription();

  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [loggingOut, setLoggingOut] = useState(false);

  // Global keyboard shortcut: Ctrl+K / Cmd+K
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (authLogout) await authLogout();
    } catch (e) {
      console.error(e);
    } finally {
      if (dbLogout) dbLogout();
      setLoggingOut(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filteredNotifications = notifications.filter((n) => {
    if (notifFilter === 'unread') return !n.read;
    if (notifFilter === 'read') return n.read;
    return true;
  });

  return (
    <>
      <header className="h-14 sm:h-16 border-b border-[rgba(42,36,32,0.06)] bg-[#FFFDF9]/85 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 print:hidden">
        {/* Left Area: Mobile Drawer Toggle + Home */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onMenuToggle}
            className="w-10 h-10 -ml-1 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-700 flex items-center justify-center lg:hidden cursor-pointer shrink-0 active:scale-95 transition-colors"
            aria-label="Abrir menu lateral"
          >
            <Menu size={20} />
          </button>

          <button
            type="button"
            onClick={() => onViewChange('dashboard')}
            aria-label="Ir para o Início (Dashboard)"
            title="Ir para o Início (Dashboard)"
            className={`inline-flex items-center gap-2 px-3 sm:px-3.5 min-h-[40px] rounded-xl border text-xs font-semibold transition-all cursor-pointer select-none whitespace-nowrap shrink-0 active:scale-[0.98] ${
              currentView === 'dashboard'
                ? 'bg-amber-500/12 border-amber-500/30 text-amber-950 shadow-2xs'
                : 'bg-white/90 hover:bg-slate-50 border-slate-200/80 text-slate-700 hover:text-slate-900'
            }`}
          >
            <Home
              size={16}
              className={currentView === 'dashboard' ? 'text-amber-600 shrink-0' : 'text-slate-500 shrink-0'}
            />
            <span>Home</span>
          </button>
        </div>

        {/* Right Area: Notifications + Logout */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {!settings?.firstSetup && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                className={`min-h-[40px] px-2.5 sm:px-3 flex items-center justify-center gap-2 rounded-xl border transition-all cursor-pointer relative active:scale-95 ${
                  showNotifications
                    ? 'bg-amber-500/12 border-amber-500/30 text-amber-950'
                    : 'border-slate-200/80 bg-white/90 hover:bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
                aria-label="Central de notificações"
                title="Notificações e alertas do sistema"
              >
                <Bell size={17} className="shrink-0" />
                <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                  Notificações
                </span>
                {unreadCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono tabular-nums flex items-center justify-center leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                  <div className="fixed sm:absolute top-14 sm:top-auto left-3 sm:left-auto right-3 sm:right-0 mt-2 sm:w-96 max-w-[calc(100vw-24px)] bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-2xl p-4 z-50 animate-slide-in-up">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                        Notificações do Ateliê
                      </h3>
                      <span className="text-amber-800 text-[11px] font-bold tabular-nums">
                        {unreadCount} não lidas
                      </span>
                    </div>

                    {/* Filters & Actions bar */}
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3 text-xs gap-2">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setNotifFilter('all')}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                            notifFilter === 'all'
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/60'
                          }`}
                        >
                          Todas
                        </button>
                        <button
                          type="button"
                          onClick={() => setNotifFilter('unread')}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                            notifFilter === 'unread'
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/60'
                          }`}
                        >
                          Não Lidas
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-bold">
                        <button
                          type="button"
                          onClick={() => markAllNotificationsAsRead()}
                          className="hover:text-amber-700 transition-colors cursor-pointer"
                        >
                          Marcar lidas
                        </button>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => clearAllNotifications()}
                          className="hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          Limpar tudo
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-85 overflow-y-auto pr-1">
                      {filteredNotifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => !n.read && markNotificationAsRead(n.id)}
                          className={`p-2.5 rounded-xl border text-xs transition-all relative cursor-pointer group ${
                            n.read
                              ? 'bg-slate-50/50 border-slate-100 text-slate-500'
                              : 'bg-[#FFFDF5] border-amber-200/60 text-slate-800 font-medium hover:bg-amber-50/40 shadow-xs'
                          }`}
                        >
                          {!n.read && (
                            <span className="absolute top-3.5 right-3 w-1.5 h-1.5 bg-amber-500 rounded-full" />
                          )}

                          <div className="flex items-start gap-2.5 pr-8">
                            <span className="mt-0.5 leading-none shrink-0 select-none">
                              {n.type === 'success' ? (
                                <CheckCircle2 size={16} className="text-emerald-600 inline" />
                              ) : n.type === 'low_stock' ? (
                                <AlertTriangle size={16} className="text-amber-500 inline" />
                              ) : n.type === 'critical_stock' ? (
                                <AlertCircle size={16} className="text-rose-500 inline" />
                              ) : (
                                <Info size={16} className="text-blue-500 inline" />
                              )}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs ${n.read ? 'text-slate-700' : 'text-slate-900 font-bold'}`}>
                                {n.title}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed break-words">
                                {n.message}
                              </p>
                              <span className="text-[9px] text-slate-400 font-mono tabular-nums mt-1 block">
                                {new Date(n.date).toLocaleDateString('pt-BR')}{' '}
                                {new Date(n.date).toLocaleTimeString('pt-BR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>

                          <div className="absolute bottom-2.5 right-2 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleNotificationRead(n.id);
                              }}
                              title={n.read ? 'Marcar como não lida' : 'Marcar como lida'}
                              className="p-1.5 sm:p-1 rounded bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-600 border border-slate-200/50 transition-colors cursor-pointer"
                            >
                              {n.read ? <EyeOff size={11} /> : <Eye size={11} />}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                clearNotification(n.id);
                              }}
                              title="Excluir"
                              className="p-1.5 sm:p-1 rounded bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200/50 transition-colors cursor-pointer"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      ))}

                      {filteredNotifications.length === 0 && (
                        <div className="py-8 text-center text-slate-400">
                          <p className="text-xs">
                            Nenhuma notificação por aqui!{' '}
                            <Sparkles size={12} className="text-amber-500 inline ml-1" />
                          </p>
                          <p className="text-[10px] mt-1">Sua caixa de mensagens está limpa.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Encerrar sessão com segurança"
            title="Encerrar sessão com segurança"
            className="min-h-[40px] px-3 sm:px-3.5 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 hover:bg-rose-50 hover:border-rose-200 text-slate-700 hover:text-rose-700 text-xs font-semibold transition-all cursor-pointer select-none whitespace-nowrap shrink-0 active:scale-[0.98] disabled:opacity-60"
          >
            <LogOut size={16} className="shrink-0" />
            <span className="hidden min-[380px]:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* Global Command Palette Modal (Ctrl+K / Cmd+K) */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        onNavigate={(view, params) => onViewChange(view, params)}
      />

      {/* Limited Mode Notice Banner when expired */}
      {isExpired && (
        <div className="bg-amber-500 text-amber-950 px-4 py-2 text-xs font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-600/30 sticky top-14 sm:top-16 z-20 shadow-xs print:hidden animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-950 shrink-0" />
            <span>
              <strong>Assinatura Vencida · Modo Limitado:</strong> Sua assinatura de 30 dias expirou. Seus dados estão 100% seguros e preservados, mas novas inserções estão pausadas até a renovação.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onViewChange('settings', { tab: 'subscription' })}
            className="px-3 py-1.5 bg-amber-950 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer shadow-sm self-start sm:self-auto"
          >
            Renovar Assinatura
          </button>
        </div>
      )}
    </>
  );
};
