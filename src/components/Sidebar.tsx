import React, { useState } from 'react';
import { useDb } from '../context/DbContext';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import {
  LayoutDashboard,
  Package,
  Layers,
  DollarSign,
  Users,
  FileText,
  ShoppingCart,
  Hammer,
  TrendingUp,
  Settings,
  X,
  ShoppingBag,
  Wand2,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string, params?: Record<string, any>) => void;
  isOpen: boolean;
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

interface SidebarNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface SidebarNavGroup {
  id: string;
  title: string;
  items: SidebarNavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onViewChange,
  isOpen,
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const { settings, user: dbUser } = useDb();
  const { user: authUser } = useAuth();
  const { canAccessModule } = usePermissions();
  const user = authUser || dbUser;
  const [isHovered, setIsHovered] = useState(false);

  const hasAuthContextUser = Boolean(authUser);
  const canViewModule = (moduleId: string): boolean => {
    if (moduleId === 'settings') return true;
    if (!hasAuthContextUser) return true;
    return canAccessModule(moduleId);
  };

  const navGroups: SidebarNavGroup[] = settings?.firstSetup
    ? [
        {
          id: 'setup',
          title: 'Configuração',
          items: [{ id: 'settings', label: 'Configuração Inicial', icon: Settings }],
        },
      ]
    : [
        {
          id: 'overview',
          title: 'Principal',
          items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
        },
        {
          id: 'operations',
          title: 'Operação & Vendas',
          items: [
            { id: 'orders', label: 'Pedidos', icon: ShoppingCart },
            { id: 'production', label: 'Produção', icon: Hammer },
            { id: 'quotes', label: 'Orçamentos', icon: FileText },
            { id: 'clients', label: 'Clientes', icon: Users },
          ],
        },
        {
          id: 'catalog',
          title: 'Produtos & Suprimentos',
          items: [
            { id: 'products', label: 'Produtos', icon: Layers },
            { id: 'pricing', label: 'Precificação', icon: DollarSign },
            { id: 'inventory', label: 'Estoque', icon: Package },
            { id: 'purchases', label: 'Compras', icon: ShoppingBag },
            { id: 'studio-admin', label: 'Studio Virtual', icon: Wand2 },
          ],
        },
        {
          id: 'management',
          title: 'Gestão & Sistema',
          items: [
            { id: 'financial', label: 'Financeiro', icon: TrendingUp },
            { id: 'settings', label: 'Configurações', icon: Settings },
          ],
        },
      ];

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canViewModule(item.id)),
    }))
    .filter((group) => group.items.length > 0);

  const handleNav = (viewId: string) => {
    onViewChange(viewId);
    onClose();
  };

  // Expanded when drawer is open on mobile, pinned on desktop, or hovered while collapsed
  const isExpanded = isOpen || isPinned || isHovered;
  const userName = user?.name || 'Administrador';
  const userRoleLabel =
    (authUser?.roleLabel && authUser.roleLabel.trim()) ||
    (dbUser?.role && dbUser.role.trim()) ||
    'Operador';

  return (
    <>
      {/* Mobile / Tablet Portrait Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-ink-900/50 backdrop-blur-xs z-40 lg:hidden transition-all duration-300"
        />
      )}

      <aside
        aria-label="Menu principal do ERP"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`fixed inset-y-0 left-0 bg-white/95 backdrop-blur-md border-r border-slate-200/80 z-40 transition-all duration-200 ease-out transform print:hidden flex flex-col h-full max-h-full overflow-hidden ${
          isOpen
            ? 'translate-x-0 w-72 sm:w-64 z-50 shadow-2xl'
            : '-translate-x-full lg:translate-x-0'
        } ${
          isExpanded
            ? 'lg:w-64 lg:shadow-xl'
            : 'lg:w-20'
        } ${!isPinned && isHovered ? 'lg:z-50' : ''}`}
      >
        {/* Brand Header + Collapse/Expand Toggle */}
        <div className="shrink-0 h-14 sm:h-16 flex items-center justify-between px-3.5 border-b border-slate-100 overflow-hidden gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl bg-amber-50/70 border border-amber-200/50">
              {settings.logo ? (
                settings.logo.startsWith('http') || settings.logo.startsWith('data:image') ? (
                  <img
                    src={settings.logo}
                    alt={settings.companyName || 'Logo do Ateliê'}
                    className="w-7 h-7 object-contain rounded-lg"
                    id="sidebar-logo"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-xl leading-none" id="sidebar-logo">
                    {settings.logo}
                  </span>
                )
              ) : (
                <div
                  className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-50 to-amber-100 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0"
                  id="sidebar-logo"
                >
                  <svg
                    className="w-4 h-4 text-amber-600"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 4v16M8 9h8" />
                    <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1" strokeDasharray="1.5 1.5" />
                  </svg>
                </div>
              )}
            </div>

            <div
              className={`transition-all duration-200 flex-1 min-w-0 ${
                isExpanded ? 'opacity-100' : 'lg:opacity-0 lg:w-0 lg:pointer-events-none'
              }`}
            >
              <h1 className="font-serif font-bold text-sm text-slate-900 tracking-wide truncate">
                {settings.companyName || 'Ateliê Sagrado'}
              </h1>
              <span className="text-[10px] text-amber-700 font-semibold tracking-wider uppercase font-mono block truncate">
                ERP Artesanal
              </span>
            </div>
          </div>

          {/* Mobile Drawer Close */}
          {isOpen && (
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-slate-100 lg:hidden text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
              aria-label="Fechar menu"
            >
              <X size={18} />
            </button>
          )}

          {/* Desktop Pin / Collapse Toggle */}
          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              className={`hidden lg:flex w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 items-center justify-center shrink-0 cursor-pointer transition-all ${
                isExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none w-0 overflow-hidden'
              }`}
              title={isPinned ? 'Recolher menu lateral' : 'Fixar menu lateral aberto'}
              aria-label={isPinned ? 'Recolher menu lateral' : 'Fixar menu lateral aberto'}
            >
              {isPinned ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            </button>
          )}
        </div>

        {/* Categorized Operational Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3 min-h-0">
          {visibleGroups.map((group, groupIndex) => (
            <div key={group.id} className="space-y-1">
              {groupIndex > 0 && !isExpanded && (
                <div className="hidden lg:block mx-3 my-1.5 border-t border-slate-200/70" />
              )}
              {isExpanded && (
                <div className="px-3 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate select-none">
                  {group.title}
                </div>
              )}

              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    id={`nav-item-${item.id}`}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center rounded-xl text-xs transition-all duration-150 cursor-pointer select-none overflow-hidden min-h-[44px] lg:min-h-[38px] active:scale-[0.98] ${
                      isActive
                        ? 'bg-gradient-to-r from-amber-500/14 via-amber-500/8 to-transparent text-amber-950 font-bold border border-amber-500/25 shadow-[0_2px_12px_rgba(212,160,57,0.12)]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/75 border border-transparent font-medium'
                    } ${isExpanded ? 'px-3 py-2 gap-3 justify-start' : 'lg:p-2 lg:justify-center'}`}
                    title={!isExpanded ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon
                      size={17}
                      className={`shrink-0 transition-colors ${
                        isActive ? 'text-amber-600' : 'text-slate-400'
                      }`}
                    />
                    <span
                      className={`font-sans whitespace-nowrap truncate transition-all duration-200 ${
                        isExpanded ? 'opacity-100 block' : 'lg:opacity-0 lg:hidden lg:w-0'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Quiet Operator Identity Footer (no duplicate profile/logout controls) */}
        <div className="shrink-0 border-t border-[rgba(42,36,32,0.06)] bg-[#FFFDF9] p-3 overflow-hidden">
          <div
            className={`flex items-center gap-2.5 ${
              isExpanded ? 'justify-start px-1' : 'lg:justify-center'
            }`}
          >
            {user?.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-amber-300/80 shrink-0 shadow-2xs"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const parent = e.currentTarget.parentElement;
                  if (parent) {
                    const fallback = parent.querySelector('.photo-fallback') as HTMLElement;
                    if (fallback) fallback.style.display = 'flex';
                  }
                }}
              />
            ) : null}
            <div
              className={`photo-fallback w-8 h-8 rounded-full bg-[#FAF3E7] items-center justify-center font-bold text-amber-800 text-[11px] shrink-0 border border-amber-200/70 ${
                user?.photoUrl ? 'hidden' : 'flex'
              }`}
            >
              {userName.substring(0, 2).toUpperCase()}
            </div>
            <div
              className={`min-w-0 flex-1 transition-all duration-200 ${
                isExpanded ? 'opacity-100 block' : 'lg:opacity-0 lg:hidden lg:w-0'
              }`}
            >
              <p className="text-xs font-bold text-slate-800 truncate leading-none">
                {userName}
              </p>
              <p className="text-[10px] text-slate-400 truncate mt-1 leading-none">
                {userRoleLabel}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
