import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  TrendingUp,
  Grid,
  Layers,
  DollarSign,
  Users,
  FileText,
  Hammer,
  ShoppingBag,
  Settings,
  X,
  Plus,
  Wand2,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';

interface MobileBottomNavProps {
  currentView: string;
  onViewChange: (view: string, params?: Record<string, any>) => void;
  onQuickAction?: (actionType: 'order' | 'client' | 'product' | 'quote') => void;
}

interface MobileModuleItem {
  id: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  color: string;
}

interface MobileModuleGroup {
  id: string;
  title: string;
  items: MobileModuleItem[];
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  onViewChange,
  onQuickAction,
}) => {
  const [showModulesSheet, setShowModulesSheet] = useState(false);
  const { user: authUser } = useAuth();
  const { canAccessModule } = usePermissions();

  const hasAuthContextUser = Boolean(authUser);
  const canViewModule = (moduleId: string): boolean => {
    if (moduleId === 'settings') return true;
    if (!hasAuthContextUser) return true;
    return canAccessModule(moduleId);
  };

  const leftTabs = [
    {
      id: 'dashboard',
      label: 'Início',
      icon: LayoutDashboard,
      isActive: currentView === 'dashboard',
    },
    {
      id: 'orders',
      label: 'Pedidos',
      icon: ShoppingCart,
      isActive: currentView === 'orders' || currentView === 'quotes',
    },
  ].filter((t) => canViewModule(t.id));

  const rightTabs = [
    {
      id: 'inventory',
      label: 'Estoque',
      icon: Package,
      isActive: currentView === 'inventory' || currentView === 'purchases',
    },
    {
      id: 'financial',
      label: 'Financeiro',
      icon: TrendingUp,
      isActive: currentView === 'financial',
    },
  ].filter((t) => canViewModule(t.id));

  const moduleGroups: MobileModuleGroup[] = [
    {
      id: 'overview',
      title: 'Principal',
      items: [
        {
          id: 'dashboard',
          label: 'Dashboard',
          desc: 'KPIs e visão geral',
          icon: LayoutDashboard,
          color: 'bg-amber-50 text-amber-700 border-amber-200/70',
        },
      ],
    },
    {
      id: 'operations',
      title: 'Operação & Vendas',
      items: [
        {
          id: 'orders',
          label: 'Pedidos',
          desc: 'Gestão de encomendas',
          icon: ShoppingCart,
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
        },
        {
          id: 'production',
          label: 'Produção',
          desc: 'Fila e cronômetros',
          icon: Hammer,
          color: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
        },
        {
          id: 'quotes',
          label: 'Orçamentos',
          desc: 'Simulações e propostas',
          icon: FileText,
          color: 'bg-sky-50 text-sky-700 border-sky-200/70',
        },
        {
          id: 'clients',
          label: 'Clientes',
          desc: 'Histórico e contatos',
          icon: Users,
          color: 'bg-blue-50 text-blue-700 border-blue-200/70',
        },
      ],
    },
    {
      id: 'catalog',
      title: 'Produtos & Suprimentos',
      items: [
        {
          id: 'products',
          label: 'Produtos',
          desc: 'Catálogo e composição',
          icon: Layers,
          color: 'bg-purple-50 text-purple-700 border-purple-200/70',
        },
        {
          id: 'pricing',
          label: 'Precificação',
          desc: 'Simulador de margens',
          icon: DollarSign,
          color: 'bg-teal-50 text-teal-700 border-teal-200/70',
        },
        {
          id: 'inventory',
          label: 'Estoque',
          desc: 'Saldos e insumos',
          icon: Package,
          color: 'bg-amber-50 text-amber-800 border-amber-200/70',
        },
        {
          id: 'purchases',
          label: 'Compras',
          desc: 'Reposição de estoque',
          icon: ShoppingBag,
          color: 'bg-rose-50 text-rose-700 border-rose-200/70',
        },
        {
          id: 'studio-admin',
          label: 'Studio Virtual',
          desc: 'Ateliê 3D dos clientes',
          icon: Wand2,
          color: 'bg-amber-50 text-amber-800 border-amber-200/70',
        },
      ],
    },
    {
      id: 'management',
      title: 'Gestão & Sistema',
      items: [
        {
          id: 'financial',
          label: 'Financeiro',
          desc: 'Caixa, DRE e PIX',
          icon: TrendingUp,
          color: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
        },
        {
          id: 'settings',
          label: 'Configurações',
          desc: 'Ateliê, perfil, plano e segurança',
          icon: Settings,
          color: 'bg-slate-100 text-slate-700 border-slate-200',
        },
      ],
    },
  ];

  const visibleGroups = moduleGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((m) => canViewModule(m.id)),
    }))
    .filter((group) => group.items.length > 0);

  const isSecondaryActive = !['dashboard', 'orders', 'inventory', 'financial'].includes(currentView);

  const handleSelectModule = (id: string) => {
    onViewChange(id);
    setShowModulesSheet(false);
  };

  return (
    <>
      {/* Bottom Sheet for Grouped Modules & Quick Actions */}
      {showModulesSheet && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end print:hidden">
          <div
            className="fixed inset-0 bg-ink-900/50 backdrop-blur-sm transition-opacity"
            onClick={() => setShowModulesSheet(false)}
          />
          <div className="relative z-10 bg-[#FFFDF9]/98 backdrop-blur-xl border-t border-slate-200/90 rounded-t-3xl shadow-2xl max-h-[86dvh] flex flex-col overflow-hidden animate-slide-in-up pb-safe">
            {/* Drag Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-slate-300/80" />
            </div>

            {/* Sheet Header */}
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-bold tracking-tight text-base text-slate-900">
                  Módulos do Ateliê
                </h3>
                <p className="text-[11px] text-slate-500">
                  Crie lançamentos rápidos ou navegue por área operacional
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModulesSheet(false)}
                className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer active:scale-95"
                aria-label="Fechar menu de módulos"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-4 overflow-y-auto space-y-5 flex-1">
              {/* 4-Column Circular Quick Actions Grid */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-3 px-1">
                  Ações Rápidas
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    {
                      action: 'order' as const,
                      label: 'Pedido',
                      icon: ShoppingCart,
                      tone: 'bg-obsidian-mesh text-amber-300 border-slate-800 glow-gold',
                    },
                    {
                      action: 'quote' as const,
                      label: 'Orçar',
                      icon: FileText,
                      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
                    },
                    {
                      action: 'product' as const,
                      label: 'Produto',
                      icon: Sparkles,
                      tone: 'bg-amber-50 text-amber-700 border-amber-200/80',
                    },
                    {
                      action: 'client' as const,
                      label: 'Cliente',
                      icon: Users,
                      tone: 'bg-sky-50 text-sky-700 border-sky-200/80',
                    },
                  ].map((qa) => {
                    const QaIcon = qa.icon;
                    return (
                      <button
                        key={qa.action}
                        type="button"
                        onClick={() => {
                          onQuickAction?.(qa.action);
                          setShowModulesSheet(false);
                        }}
                        className="flex flex-col items-center gap-1.5 p-1.5 rounded-2xl active:scale-95 transition-transform cursor-pointer"
                      >
                        <div className={`w-12 h-12 rounded-full border flex items-center justify-center shadow-xs ${qa.tone}`}>
                          <QaIcon size={19} />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-800 truncate">
                          {qa.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grouped Modules */}
              <div className="space-y-4">
                {visibleGroups.map((group) => (
                  <div key={group.id}>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 px-1">
                      {group.title}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {group.items.map((mod) => {
                        const Icon = mod.icon;
                        const active = currentView === mod.id;
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => handleSelectModule(mod.id)}
                            className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 cursor-pointer active:scale-98 min-h-[60px] ${
                              active
                                ? 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/30 shadow-xs'
                                : 'bg-white border-slate-200/80 hover:border-slate-300'
                            }`}
                          >
                            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${mod.color}`}>
                              <Icon size={17} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className={`text-xs font-bold truncate ${active ? 'text-amber-950' : 'text-slate-900'}`}>
                                {mod.label}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                {mod.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Frosted Floating Glass Dock (Mobile & Tablet Portrait < lg) */}
      <nav
        aria-label="Navegação inferior mobile"
        className="fixed bottom-0 sm:bottom-3 left-0 sm:left-4 right-0 sm:right-4 z-30 lg:hidden sm:max-w-lg sm:mx-auto glass-nav rounded-t-3xl sm:rounded-full pb-safe print:hidden"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1.5">
          {leftTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setShowModulesSheet(false);
                  onViewChange(tab.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 h-full relative transition-colors cursor-pointer select-none active:scale-95 ${
                  tab.isActive
                    ? 'text-amber-800 font-bold'
                    : 'text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition-all ${
                    tab.isActive ? 'bg-amber-500/15 text-amber-700 shadow-2xs' : ''
                  }`}
                >
                  <Icon size={18} strokeWidth={tab.isActive ? 2.4 : 2} />
                </div>
                <span className="text-[10px] leading-none tracking-tight">
                  {tab.label}
                </span>
              </button>
            );
          })}

          {/* Center Orbital Hub: Quick Actions + All Modules */}
          <div className="flex items-center justify-center col-start-3">
            <button
              type="button"
              onClick={() => setShowModulesSheet((prev) => !prev)}
              aria-label="Abrir central de módulos e ações rápidas"
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer select-none active:scale-95 ${
                showModulesSheet || isSecondaryActive
                  ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-[0_6px_20px_rgba(212,160,57,0.45)] ring-4 ring-amber-500/20'
                  : 'bg-obsidian-mesh text-white shadow-[0_8px_20px_rgba(17,22,29,0.28)] border border-white/15'
              }`}
            >
              {showModulesSheet ? (
                <X size={20} strokeWidth={2.4} />
              ) : isSecondaryActive ? (
                <Grid size={19} strokeWidth={2.3} className="text-white" />
              ) : (
                <Plus size={22} strokeWidth={2.4} className="text-amber-300" />
              )}
            </button>
          </div>

          {rightTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setShowModulesSheet(false);
                  onViewChange(tab.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 h-full relative transition-colors cursor-pointer select-none active:scale-95 ${
                  tab.isActive
                    ? 'text-amber-800 font-bold'
                    : 'text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition-all ${
                    tab.isActive ? 'bg-amber-500/15 text-amber-700 shadow-2xs' : ''
                  }`}
                >
                  <Icon size={18} strokeWidth={tab.isActive ? 2.4 : 2} />
                </div>
                <span className="text-[10px] leading-none tracking-tight">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
