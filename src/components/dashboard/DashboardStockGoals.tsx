import React from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { InventoryItem, Order } from '../../types/erp';
import { AnimatedMetric } from '../ui';

interface DashboardStockGoalsProps {
  inventory: InventoryItem[];
  activeOrders: Order[];
  goals: {
    faturamento: number;
    lucro: number;
    vendas: number;
    producao: number;
  };
  currentMonthFaturamento: number;
  currentMonthLucro: number;
  currentMonthOrdersCount: number;
  currentMonthProducaoCount: number;
  onViewChange?: (view: string, params?: Record<string, any>) => void;
}

export const DashboardStockGoals: React.FC<DashboardStockGoalsProps> = ({
  inventory,
  goals,
  currentMonthFaturamento,
  currentMonthLucro,
  currentMonthOrdersCount,
  currentMonthProducaoCount,
  onViewChange,
}) => {
  const totalStockVal = inventory
    .filter((i) => !i.isDeleted)
    .reduce((sum, i) => sum + i.quantity * i.unitValue, 0);

  const criticalItems = inventory.filter((i) => !i.isDeleted && i.quantity === 0);
  const lowStockItems = inventory.filter(
    (i) => !i.isDeleted && i.quantity > 0 && i.quantity <= i.minQuantity
  );

  const getPct = (current: number, target: number) => {
    if (target <= 0) return 100;
    return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
  };

  const getGoalColor = (pct: number) => {
    if (pct < 50) return 'bg-rose-500';
    if (pct < 80) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getGoalTextColor = (pct: number) => {
    if (pct < 50) return 'text-rose-600 dark:text-rose-400';
    if (pct < 80) return 'text-amber-700 dark:text-amber-400';
    return 'text-emerald-700 dark:text-emerald-400';
  };

  const faturamentoPct = getPct(currentMonthFaturamento, goals.faturamento);
  const lucroPct = getPct(currentMonthLucro, goals.lucro);
  const vendasPct = getPct(currentMonthOrdersCount, goals.vendas);
  const producaoPct = getPct(currentMonthProducaoCount, goals.producao);

  const goalRows = [
    {
      label: 'Faturamento do Mês',
      pct: faturamentoPct,
      detail: `R$ ${currentMonthFaturamento.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} / R$ ${goals.faturamento.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`,
    },
    {
      label: 'Lucro Líquido do Mês',
      pct: lucroPct,
      detail: `R$ ${currentMonthLucro.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} / R$ ${goals.lucro.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`,
    },
    {
      label: 'Pedidos Vendidos',
      pct: vendasPct,
      detail: `${currentMonthOrdersCount} / ${goals.vendas} pedidos`,
    },
    {
      label: 'Peças Concluídas',
      pct: producaoPct,
      detail: `${currentMonthProducaoCount} / ${goals.producao} peças`,
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Stock Health Card */}
      <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-4 transition-colors erp-card-hover">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Saúde do Estoque
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Insumos críticos e capital imobilizado
            </p>
          </div>
          {onViewChange && (
            <button
              type="button"
              onClick={() => onViewChange('inventory')}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-indigo-400 flex items-center gap-1 cursor-pointer min-h-[34px] px-1.5 rounded-lg"
            >
              <span>Estoque</span>
              <ArrowRight size={12} />
            </button>
          )}
        </div>

        {/* Unboxed Clean 3-Stat Strip */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <button
            type="button"
            onClick={() => onViewChange?.('inventory')}
            className="text-left cursor-pointer group min-w-0"
          >
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Imobilizado
            </span>
            <AnimatedMetric
              value={totalStockVal}
              prefix="R$ "
              decimals={0}
              className="text-xs sm:text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-indigo-400 truncate block"
            />
          </button>

          <button
            type="button"
            onClick={() => onViewChange?.('inventory', { status: 'out_of_stock' })}
            className="text-left cursor-pointer group"
          >
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Zerados</span>
            <AnimatedMetric
              value={criticalItems.length}
              className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400 block"
            />
          </button>

          <button
            type="button"
            onClick={() => onViewChange?.('inventory', { status: 'low_stock' })}
            className="text-left cursor-pointer group"
          >
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Baixos</span>
            <AnimatedMetric
              value={lowStockItems.length}
              className="text-xs sm:text-sm font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400 block"
            />
          </button>
        </div>

        {/* Urgent Restock Items */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <AlertTriangle size={13} className="text-amber-500" />
              Reposição Prioritária
            </span>
            {onViewChange && (criticalItems.length > 0 || lowStockItems.length > 0) && (
              <button
                type="button"
                onClick={() => onViewChange('purchases')}
                className="text-[11px] font-semibold text-emerald-700 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Lista de Compras
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-[145px] overflow-y-auto">
            {criticalItems.slice(0, 3).map((i) => (
              <div
                key={i.id}
                onClick={() => onViewChange?.('inventory', { search: i.name })}
                className="flex justify-between items-center py-2 text-xs cursor-pointer hover:text-rose-700 dark:hover:text-rose-400"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-2">
                  {i.name}
                </span>
                <span className="font-mono tabular-nums text-[11px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                  0 {i.unit} · Esgotado
                </span>
              </div>
            ))}

            {lowStockItems.slice(0, 3).map((i) => (
              <div
                key={i.id}
                onClick={() => onViewChange?.('inventory', { search: i.name })}
                className="flex justify-between items-center py-2 text-xs cursor-pointer hover:text-amber-700 dark:hover:text-amber-400"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-2">
                  {i.name}
                </span>
                <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                  {i.quantity} {i.unit} (mín {i.minQuantity})
                </span>
              </div>
            ))}

            {criticalItems.length === 0 && lowStockItems.length === 0 && (
              <p className="text-center text-xs text-slate-400 dark:text-slate-500 py-5">
                Todos os insumos estão abastecidos.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 2. Monthly Goals Card */}
      <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-4 transition-colors erp-card-hover">
        <div className="border-b border-slate-100 dark:border-white/10 pb-3">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Metas do Mês</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Progresso em relação aos objetivos estipulados
          </p>
        </div>

        <div className="space-y-3.5">
          {goalRows.map((g) => (
            <div key={g.label} className="space-y-1.5">
              <div className="flex flex-wrap justify-between items-baseline text-xs gap-x-2 gap-y-0.5">
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {g.label}
                </span>
                <div className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                  <span className={`font-bold mr-1.5 ${getGoalTextColor(g.pct)}`}>{g.pct}%</span>
                  <span>({g.detail})</span>
                </div>
              </div>
              <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${getGoalColor(g.pct)}`}
                  style={{ width: `${g.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
