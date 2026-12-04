import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { ShoppingBag, CreditCard, Tag, ArrowRight, Package } from 'lucide-react';
import { Order, Product, InventoryItem, FinancialTransaction } from '../../types/erp';
import { roundCurrency, safeNumber } from '../../utils/finance';

interface DashboardProductsPlatformProps {
  activeOrders: Order[];
  products: Product[];
  inventory: InventoryItem[];
  transactions?: FinancialTransaction[];
  onViewChange?: (view: string, params?: Record<string, any>) => void;
}

export const DashboardProductsPlatform: React.FC<DashboardProductsPlatformProps> = ({
  activeOrders,
  products,
  inventory,
  transactions = [],
  onViewChange,
}) => {
  const CHART_COLORS = ['#10B981', '#6366F1', '#D4A039', '#0EA5E9', '#8B5CF6', '#64748B'];
  const [distributionMode, setDistributionMode] = useState<'category' | 'payment'>('category');

  const rankingData = useMemo(() => {
    const productSales: Record<
      string,
      { qty: number; revenue: number; id: string; category: string }
    > = {};

    activeOrders
      .filter((o) => !o.isCancelled && o.status !== 'cancelled')
      .forEach((o) => {
        o.items.forEach((item) => {
          const prod = products.find(
            (p) =>
              p.id === item.productId || p.sku === item.productId || p.name === item.productName
          );
          const name = item.productName || prod?.name || 'Produto Não Identificado';
          if (!productSales[name]) {
            productSales[name] = {
              qty: 0,
              revenue: 0,
              id: item.productId,
              category: prod?.category || 'Geral',
            };
          }
          productSales[name].qty += safeNumber(item.quantity, 1);
          productSales[name].revenue += safeNumber(item.total, 0);
        });
      });

    return Object.keys(productSales)
      .map((name) => {
        const sales = productSales[name];
        const prod = products.find((p) => p.id === sales.id || p.name === name);
        let costPerUnit = 0;
        if (prod && prod.composition && Array.isArray(prod.composition)) {
          prod.composition.forEach((comp) => {
            const mat = inventory.find((i) => i.id === comp.materialId);
            costPerUnit += safeNumber(comp.quantity, 0) * safeNumber(mat?.unitValue, 0);
          });
        }
        const totalCost = costPerUnit * sales.qty;
        const profit = Math.max(0, sales.revenue - totalCost);

        return {
          id: sales.id,
          name,
          category: sales.category,
          qty: sales.qty,
          revenue: roundCurrency(sales.revenue),
          profit: roundCurrency(profit),
          image: prod?.image || '',
        };
      })
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 4);
  }, [activeOrders, products, inventory]);

  const categoryData = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    activeOrders
      .filter((o) => !o.isCancelled && o.status !== 'cancelled')
      .forEach((o) => {
        o.items.forEach((item) => {
          const prod = products.find(
            (p) =>
              p.id === item.productId || p.sku === item.productId || p.name === item.productName
          );
          const cat = prod?.category || 'Geral';
          categoryTotals[cat] = (categoryTotals[cat] || 0) + safeNumber(item.total, 0);
        });
      });

    return Object.entries(categoryTotals)
      .map(([name, value]) => ({ name, value: roundCurrency(value) }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [activeOrders, products]);

  const paymentMethodData = useMemo(() => {
    const methodLabels: Record<string, string> = {
      pix: 'PIX',
      credit_card: 'Cartão de Crédito',
      debit_card: 'Cartão de Débito',
      cash: 'Dinheiro',
      bank_slip: 'Boleto',
      transfer: 'Transferência',
    };

    const methodTotals: Record<string, number> = {};
    transactions
      .filter((t) => !t.isDeleted && t.type === 'income')
      .forEach((t) => {
        const key = t.paymentMethod || 'pix';
        const label = methodLabels[key] || key;
        methodTotals[label] = (methodTotals[label] || 0) + safeNumber(t.value, 0);
      });

    return Object.entries(methodTotals)
      .map(([name, value]) => ({ name, value: roundCurrency(value) }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const activeDistributionData =
    distributionMode === 'category' ? categoryData : paymentMethodData;
  const totalDistributionValue = activeDistributionData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
      {/* 1. Ranked Top Products (PlanIQ Task Statistics numbered row aesthetic) */}
      <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-4 flex flex-col justify-between transition-colors erp-card-hover">
        <div>
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Produtos em Destaque
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ranking por volume vendido e lucro após insumos
              </p>
            </div>
            {onViewChange && (
              <button
                type="button"
                onClick={() => onViewChange('products')}
                className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-indigo-400 flex items-center gap-1 cursor-pointer min-h-[34px] px-1.5 rounded-lg"
              >
                <span>Catálogo</span>
                <ArrowRight size={12} />
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/5 mt-2">
            {rankingData.map((item, idx) => (
              <div
                key={item.id || idx}
                onClick={() => onViewChange?.('products')}
                className="flex items-center justify-between gap-2 py-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] px-2 -mx-2 rounded-xl transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <span className="font-mono tabular-nums text-xs font-bold text-slate-400 dark:text-slate-500 w-4 shrink-0">
                    {idx + 1}
                  </span>

                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200/60 dark:border-white/10 shrink-0 overflow-hidden flex items-center justify-center text-slate-500 dark:text-slate-300">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Package size={16} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-xs sm:text-[13px] text-slate-900 dark:text-white truncate group-hover:text-emerald-700 dark:group-hover:text-indigo-400 transition-colors">
                      {item.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <span className="font-mono tabular-nums shrink-0">{item.qty} un</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.category}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2">
                  <p className="font-mono tabular-nums font-bold text-xs text-slate-900 dark:text-white">
                    R$ {item.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">
                    +R$ {item.profit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            ))}

            {rankingData.length === 0 && (
              <div className="text-center py-10 space-y-2">
                <ShoppingBag size={22} className="mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nenhum pedido de venda registrado até o momento.
                </p>
                {onViewChange && (
                  <button
                    type="button"
                    onClick={() => onViewChange('orders')}
                    className="mt-1 text-xs font-semibold text-emerald-700 dark:text-indigo-400 hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    Criar Primeiro Pedido <ArrowRight size={12} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Distribution Donut (Categories / Payment Methods) */}
      <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-4 flex flex-col justify-between transition-colors erp-card-hover">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 pb-3">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {distributionMode === 'category'
                  ? 'Vendas por Categoria'
                  : 'Receitas por Pagamento'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Composição do faturamento do ateliê
              </p>
            </div>

            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/70 dark:border-white/10 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setDistributionMode('category')}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  distributionMode === 'category'
                    ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Tag size={11} /> Categorias
              </button>
              <button
                type="button"
                onClick={() => setDistributionMode('payment')}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  distributionMode === 'payment'
                    ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <CreditCard size={11} /> Pagamentos
              </button>
            </div>
          </div>

          {activeDistributionData.length > 0 ? (
            <>
              <div className="h-44 sm:h-48 flex items-center justify-center relative mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activeDistributionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={72}
                      paddingAngle={3}
                      dataKey="value"
                      animationDuration={650}
                    >
                      {activeDistributionData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [
                        `R$ ${Number(val ?? 0).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                        })}`,
                        'Faturamento',
                      ]}
                      contentStyle={{
                        fontSize: '11px',
                        borderRadius: '10px',
                        border: '1px solid rgba(148,163,184,0.2)',
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        backdropFilter: 'blur(8px)',
                        color: '#F8FAFC',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute flex flex-col items-center select-none pointer-events-none">
                  <span className="text-base font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                    R${' '}
                    {totalDistributionValue > 1000
                      ? `${(totalDistributionValue / 1000).toFixed(1)}k`
                      : totalDistributionValue.toFixed(0)}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                    Total
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-slate-100 dark:border-white/10">
                {activeDistributionData.map((item, idx) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{item.name}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      {totalDistributionValue > 0
                        ? `${Math.round((item.value / totalDistributionValue) * 100)}%`
                        : '0%'}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12 space-y-1 text-xs text-slate-400 dark:text-slate-500">
              {distributionMode === 'category'
                ? 'Aguardando primeiros pedidos para consolidar categorias.'
                : 'Nenhuma transação financeira classificada por meio de pagamento.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
