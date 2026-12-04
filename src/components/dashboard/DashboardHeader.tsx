import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Users,
  Sparkles,
  FileText,
  Edit2,
  Check,
  Plus,
  ArrowUpRight,
} from 'lucide-react';
import { useDb } from '../../context/DbContext';
import { Order, Quote } from '../../types/erp';
import { getTodayLocalIso, toDateIsoPrefix } from '../../utils/date';

interface DashboardHeaderProps {
  onQuickAction: (actionType: 'order' | 'client' | 'product' | 'quote') => void;
  activeOrders: Order[];
  quotes: Quote[];
  bannerConfig: BannerConfig;
  setBannerConfig: React.Dispatch<React.SetStateAction<BannerConfig>>;
}

export interface BannerConfig {
  title: string;
  description: string;
  highlightColor: string;
  bgImage: string;
  showBanner: boolean;
  showBtn1: boolean;
  btn1Text: string;
  btn1Icon: string;
  showBtn2: boolean;
  btn2Text: string;
  btn2Icon: string;
  showBtn3: boolean;
  btn3Text: string;
  btn3Icon: string;
  showBtn4: boolean;
  btn4Text: string;
  btn4Icon: string;
}

export const DEFAULT_BANNER: BannerConfig = {
  title: 'Painel Executivo do Ateliê',
  description:
    'Acompanhe sua produção artesanal, nível de insumos, cronograma de entregas e fluxo financeiro em tempo real.',
  highlightColor: '#10B981',
  bgImage: '',
  showBanner: true,
  showBtn1: true,
  btn1Text: 'Novo Pedido',
  btn1Icon: 'ShoppingCart',
  showBtn2: true,
  btn2Text: 'Novo Cliente',
  btn2Icon: 'Users',
  showBtn3: true,
  btn3Text: 'Novo Produto',
  btn3Icon: 'Sparkles',
  showBtn4: true,
  btn4Text: 'Orçamento',
  btn4Icon: 'DollarSign',
};

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  onQuickAction,
  activeOrders,
  quotes,
  bannerConfig,
}) => {
  const { settings, updateSettings, user } = useDb();
  const [isEditingName, setIsEditingName] = useState(false);
  const [companyNameInput, setCompanyNameInput] = useState(settings?.companyName || 'Ateliê Sagrado');

  useEffect(() => {
    if (settings?.companyName) {
      setCompanyNameInput(settings.companyName);
    }
  }, [settings?.companyName]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    let periodGreeting = 'Bom dia';
    if (hour >= 12 && hour < 18) periodGreeting = 'Boa tarde';
    else if (hour >= 18 || hour < 5) periodGreeting = 'Boa noite';
    return `Salve Maria, ${periodGreeting}`;
  };

  const handleSaveCompanyName = () => {
    if (companyNameInput.trim()) {
      updateSettings({ companyName: companyNameInput.trim() });
      setIsEditingName(false);
    }
  };

  const formattedDate = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const capitalizedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

  const todayStr = getTodayLocalIso();
  const nonCancelledOrders = activeOrders.filter((o) => !o.isCancelled && o.status !== 'cancelled');
  const inProductionCount = nonCancelledOrders.filter((o) =>
    ['production', 'finishing'].includes(o.status)
  ).length;
  const deliveriesTodayCount = nonCancelledOrders.filter(
    (o) => toDateIsoPrefix(o.dueDate) === todayStr
  ).length;
  const pendingQuotesCount = quotes.filter((q) => !q.isDeleted && q.status === 'pending').length;

  const firstName = (user?.name || settings?.userName || '').split(' ')[0];

  const handleAction = (btnIcon: string) => {
    if (btnIcon === 'ShoppingCart') onQuickAction('order');
    else if (btnIcon === 'Users') onQuickAction('client');
    else if (btnIcon === 'Sparkles') onQuickAction('product');
    else if (btnIcon === 'DollarSign') onQuickAction('quote');
  };

  const quickActions = [
    bannerConfig.showBtn1 && {
      key: 'btn1',
      iconKey: bannerConfig.btn1Icon,
      label: bannerConfig.btn1Text,
      icon: <Plus size={18} />,
      primary: true,
    },
    bannerConfig.showBtn2 && {
      key: 'btn2',
      iconKey: bannerConfig.btn2Icon,
      label: bannerConfig.btn2Text,
      icon: <Users size={16} />,
      primary: false,
    },
    bannerConfig.showBtn3 && {
      key: 'btn3',
      iconKey: bannerConfig.btn3Icon,
      label: bannerConfig.btn3Text,
      icon: <Sparkles size={16} />,
      primary: false,
    },
    bannerConfig.showBtn4 && {
      key: 'btn4',
      iconKey: bannerConfig.btn4Icon,
      label: bannerConfig.btn4Text,
      icon: <FileText size={16} />,
      primary: false,
    },
  ].filter(Boolean) as Array<{
    key: string;
    iconKey: string;
    label: string;
    icon: React.ReactNode;
    primary: boolean;
  }>;

  return (
    <div className="space-y-4 no-print">
      {/* Executive Welcome Hero Strip (PlanIQ & Aivora hybrid) */}
      <div
        className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#121520]/95 backdrop-blur-md px-4 py-4 sm:px-7 sm:py-6 transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        style={
          bannerConfig.showBanner && bannerConfig.bgImage
            ? {
                backgroundImage: `linear-gradient(120deg, rgba(255,255,255,0.94), rgba(255,255,255,0.88)), url(${bannerConfig.bgImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : undefined
        }
      >
        {/* Subtle ambient slow aura */}
        {!bannerConfig.bgImage && (
          <div
            className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-emerald-500/[0.06] dark:bg-indigo-500/[0.12] blur-3xl animate-ambient-drift"
            aria-hidden="true"
          />
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 relative z-10">
          {/* Left: Quiet Kicker + Display Greeting + Unboxed Operational Summary */}
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {getGreeting()}
              </span>
              <span aria-hidden="true">·</span>
              <span>{capitalizedDate}</span>
              <span className="hidden min-[420px]:inline" aria-hidden="true">·</span>
              <span className="tabular-nums font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {inProductionCount} em produção / {deliveriesTodayCount} para hoje
              </span>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {isEditingName ? (
                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  <input
                    type="text"
                    value={companyNameInput}
                    onChange={(e) => setCompanyNameInput(e.target.value)}
                    className="flex-1 sm:flex-initial min-w-0 px-3 py-1.5 text-base sm:text-lg font-semibold border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white bg-slate-50 dark:bg-white/5 focus:ring-2 focus:ring-emerald-500/20"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveCompanyName();
                      if (e.key === 'Escape') setIsEditingName(false);
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSaveCompanyName}
                    className="w-9 h-9 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 rounded-xl hover:bg-emerald-100 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                    title="Salvar nome do ateliê"
                  >
                    <Check size={15} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="text-xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                    {firstName
                      ? `Bem-vindo de volta, ${firstName}`
                      : settings?.companyName || 'Ateliê Sagrado'}
                  </h1>
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0"
                    title={`Editar nome (${settings?.companyName || 'Ateliê Sagrado'})`}
                    aria-label="Editar nome do ateliê"
                  >
                    <Edit2 size={14} />
                  </button>
                </div>
              )}
            </div>

            {bannerConfig.showBanner && (
              <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {settings?.companyName || 'Ateliê Sagrado'}
                </span>{' '}
                — {bannerConfig.description}
                {pendingQuotesCount > 0 && (
                  <span className="ml-1.5 text-amber-700 dark:text-amber-400 font-medium">
                    ({pendingQuotesCount} orçamento{pendingQuotesCount > 1 ? 's' : ''} aguardando retorno)
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Right: Desktop/Tablet Streamlined Quick Action Toolbar */}
          {bannerConfig.showBanner && (
            <>
              <div className="hidden sm:flex flex-wrap items-center gap-2 shrink-0">
                {bannerConfig.showBtn2 && (
                  <button
                    type="button"
                    onClick={() => handleAction(bannerConfig.btn2Icon)}
                    className="px-3.5 py-2 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-200/80 dark:border-white/10 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.98]"
                  >
                    <Users size={13} className="text-slate-500 dark:text-slate-400" />
                    <span>{bannerConfig.btn2Text}</span>
                  </button>
                )}

                {bannerConfig.showBtn3 && (
                  <button
                    type="button"
                    onClick={() => handleAction(bannerConfig.btn3Icon)}
                    className="px-3.5 py-2 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-200/80 dark:border-white/10 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.98]"
                  >
                    <Sparkles size={13} className="text-slate-500 dark:text-slate-400" />
                    <span>{bannerConfig.btn3Text}</span>
                  </button>
                )}

                {bannerConfig.showBtn4 && (
                  <button
                    type="button"
                    onClick={() => handleAction(bannerConfig.btn4Icon)}
                    className="px-3.5 py-2 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-200/80 dark:border-white/10 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.98]"
                  >
                    <FileText size={13} className="text-slate-500 dark:text-slate-400" />
                    <span>{bannerConfig.btn4Text}</span>
                  </button>
                )}

                {bannerConfig.showBtn1 && (
                  <button
                    type="button"
                    onClick={() => handleAction(bannerConfig.btn1Icon)}
                    className="px-4 py-2 bg-gradient-to-r from-slate-900 to-slate-800 dark:from-indigo-600 dark:to-indigo-500 hover:opacity-95 text-white font-semibold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm glow-indigo active:scale-[0.98]"
                  >
                    <Plus size={14} />
                    <span>{bannerConfig.btn1Text}</span>
                    <ArrowUpRight size={13} className="opacity-70" />
                  </button>
                )}
              </div>

              {/* Mobile Native 4-Column Circular Quick Actions Grid */}
              {quickActions.length > 0 && (
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-white/10 sm:hidden">
                  {quickActions.map((act) => (
                    <button
                      key={act.key}
                      type="button"
                      onClick={() => handleAction(act.iconKey)}
                      className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl active:scale-95 transition-transform cursor-pointer"
                    >
                      <span
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${
                          act.primary
                            ? 'bg-slate-900 dark:bg-indigo-500 text-white shadow-sm glow-indigo'
                            : 'bg-slate-100/90 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/10'
                        }`}
                      >
                        {act.icon}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 text-center leading-tight line-clamp-1">
                        {act.label.replace('Novo ', '')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
