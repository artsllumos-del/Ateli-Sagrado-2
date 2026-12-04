import React from 'react';
import { AlertTriangle, Hammer, Package, FileText, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Order, InventoryItem, Quote, ProductionTask } from '../../types/erp';
import { getTodayLocalIso, isDateOverdue } from '../../utils/date';

interface DashboardAlertsProps {
  onViewChange: (view: string, params?: Record<string, any>) => void;
  activeOrders: Order[];
  inventory: InventoryItem[];
  quotes: Quote[];
  productionTasks: ProductionTask[];
  pausedTaskIds: string[];
}

export const DashboardAlerts: React.FC<DashboardAlertsProps> = ({
  onViewChange,
  activeOrders,
  inventory,
  quotes,
  productionTasks,
  pausedTaskIds,
}) => {
  const todayStr = getTodayLocalIso();

  const delayedOrders = activeOrders.filter(
    (o) =>
      !o.isCancelled &&
      !['completed', 'shipped', 'delivered', 'cancelled'].includes(o.status) &&
      isDateOverdue(o.dueDate, todayStr)
  );

  const pausedTasks = productionTasks.filter((t) => pausedTaskIds.includes(t.id));
  const criticalStockItems = inventory.filter((i) => !i.isDeleted && i.quantity === 0);
  const lowStockItems = inventory.filter(
    (i) => !i.isDeleted && i.quantity > 0 && i.quantity <= i.minQuantity
  );
  const reorderPointItems = inventory.filter((i) => {
    if (i.isDeleted) return false;
    const avail = i.available ?? i.quantity;
    const point = i.reorderPoint || i.minQuantity;
    return avail > 0 && avail <= point && i.quantity > i.minQuantity;
  });
  const reservedExhaustedItems = inventory.filter((i) => {
    if (i.isDeleted) return false;
    const avail = i.available ?? i.quantity;
    return i.quantity > 0 && avail === 0 && (i.reserved || 0) > 0;
  });

  const quotesWithReservations = quotes.filter(
    (q) => !q.isDeleted && (q.status === 'pending' || q.status === 'analysis')
  );

  interface AlertItem {
    id: string;
    title: string;
    message: string;
    priority: 'Alta' | 'Média' | 'Baixa';
    icon: React.ReactNode;
    accentText: string;
    actionText: string;
    targetView: string;
    targetParams?: Record<string, any>;
  }

  const alertsList: AlertItem[] = [];

  if (delayedOrders.length > 0) {
    alertsList.push({
      id: 'delayed_orders',
      title: 'Pedidos em Atraso',
      message: `${delayedOrders.length} pedido(s) ultrapassaram o prazo (${delayedOrders
        .map((o) => o.orderNumber)
        .slice(0, 3)
        .join(', ')}).`,
      priority: 'Alta',
      icon: <Hammer className="text-rose-600 dark:text-rose-400" size={14} />,
      accentText: 'text-rose-600 dark:text-rose-400',
      actionText: 'Ver Pedidos',
      targetView: 'orders',
      targetParams: { status: 'delayed' },
    });
  }

  if (pausedTasks.length > 0) {
    alertsList.push({
      id: 'paused_productions',
      title: 'Produções Pausadas',
      message: `${pausedTasks.length} peça(s) pausadas no chão de fábrica.`,
      priority: 'Alta',
      icon: <AlertTriangle className="text-rose-600 dark:text-rose-400" size={14} />,
      accentText: 'text-rose-600 dark:text-rose-400',
      actionText: 'Retomar',
      targetView: 'production',
    });
  }

  if (criticalStockItems.length > 0) {
    alertsList.push({
      id: 'critical_stock',
      title: 'Insumos Zerados',
      message: `${criticalStockItems.length} item(ns) sem saldo: ${criticalStockItems
        .map((m) => m.name)
        .slice(0, 2)
        .join(', ')}.`,
      priority: 'Alta',
      icon: <Package className="text-rose-600 dark:text-rose-400" size={14} />,
      accentText: 'text-rose-600 dark:text-rose-400',
      actionText: 'Comprar Insumos',
      targetView: 'purchases',
    });
  }

  if (lowStockItems.length > 0) {
    alertsList.push({
      id: 'low_stock',
      title: 'Estoque Abaixo do Mínimo',
      message: `${lowStockItems.length} insumo(s) abaixo da segurança: ${lowStockItems
        .map((m) => m.name)
        .slice(0, 2)
        .join(', ')}.`,
      priority: 'Média',
      icon: <Package className="text-amber-600 dark:text-amber-400" size={14} />,
      accentText: 'text-amber-700 dark:text-amber-400',
      actionText: 'Ver Estoque',
      targetView: 'inventory',
      targetParams: { status: 'low_stock' },
    });
  }

  if (reservedExhaustedItems.length > 0) {
    alertsList.push({
      id: 'reserved_exhausted',
      title: 'Saldo Livre Comprometido',
      message: `${reservedExhaustedItems.length} insumo(s) 100% comprometidos por reservas.`,
      priority: 'Alta',
      icon: <Package className="text-amber-600 dark:text-amber-400" size={14} />,
      accentText: 'text-amber-700 dark:text-amber-400',
      actionText: 'Ver Reservas',
      targetView: 'inventory',
    });
  }

  if (reorderPointItems.length > 0) {
    alertsList.push({
      id: 'reorder_point',
      title: 'Ponto de Reposição',
      message: `${reorderPointItems.length} insumo(s) atingiram o ponto de reposição.`,
      priority: 'Média',
      icon: <Package className="text-blue-600 dark:text-blue-400" size={14} />,
      accentText: 'text-blue-700 dark:text-blue-400',
      actionText: 'Repor',
      targetView: 'purchases',
    });
  }

  if (quotesWithReservations.length > 0) {
    alertsList.push({
      id: 'pending_quotes_res',
      title: 'Orçamentos Retendo Materiais',
      message: `${quotesWithReservations.length} orçamento(s) em aberto com reserva de estoque.`,
      priority: 'Baixa',
      icon: <FileText className="text-indigo-600 dark:text-indigo-400" size={14} />,
      accentText: 'text-indigo-700 dark:text-indigo-400',
      actionText: 'Orçamentos',
      targetView: 'quotes',
    });
  }

  return (
    <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-4 no-print transition-colors erp-card-hover">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 pb-3">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Resumo Operacional & Alertas
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pontos de atenção identificados automaticamente no ERP
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
          {alertsList.length} aviso{alertsList.length === 1 ? '' : 's'}
        </span>
      </div>

      {alertsList.length === 0 ? (
        <div className="py-5 flex items-center justify-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium text-center">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>Operação em conformidade — nenhum alerta crítico no momento.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {alertsList.map((alert) => (
            <div
              key={alert.id}
              className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex flex-col justify-between gap-3 text-xs erp-card-hover"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {alert.icon}
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {alert.title}
                    </span>
                  </div>
                  <span className={`text-[11px] font-semibold shrink-0 ${alert.accentText}`}>
                    {alert.priority}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                  {alert.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onViewChange(alert.targetView, alert.targetParams)}
                className="inline-flex items-center gap-1 min-h-[34px] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-indigo-400 transition-colors cursor-pointer self-start group"
              >
                <span>{alert.actionText}</span>
                <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
