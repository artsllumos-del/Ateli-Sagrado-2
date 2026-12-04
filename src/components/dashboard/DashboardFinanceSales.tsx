import React, { useState, useMemo } from 'react';
import {
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { CheckCircle, Clock } from 'lucide-react';
import { FinancialTransaction, Order, Quote } from '../../types/erp';
import { roundCurrency, safeNumber, safeDiv } from '../../utils/finance';
import { getTodayLocalIso, toDateIsoPrefix, addDaysLocal } from '../../utils/date';
import { AnimatedMetric } from '../ui';

interface DashboardFinanceSalesProps {
  transactions: FinancialTransaction[];
  activeOrders: Order[];
  quotes: Quote[];
}

export const DashboardFinanceSales: React.FC<DashboardFinanceSalesProps> = ({
  transactions,
  activeOrders,
  quotes,
}) => {
  const [financeFilter, setFinanceFilter] = useState<'today' | 'week' | 'month' | 'year'>('month');
  const [chartView, setChartView] = useState<'bars' | 'curve'>('bars');

  const todayStr = getTodayLocalIso();
  const oneWeekAgoStr = addDaysLocal(todayStr, -6);

  const isDateInFinanceFilter = (dateStr?: string | null) => {
    const iso = toDateIsoPrefix(dateStr);
    if (!iso) return false;
    if (financeFilter === 'today') return iso === todayStr;
    if (financeFilter === 'week') return iso >= oneWeekAgoStr && iso <= todayStr;
    if (financeFilter === 'month') return iso.startsWith(todayStr.substring(0, 7));
    if (financeFilter === 'year') return iso.startsWith(todayStr.substring(0, 4));
    return true;
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => !t.isDeleted && isDateInFinanceFilter(t.date));
  }, [transactions, financeFilter, todayStr, oneWeekAgoStr]);

  const financeStats = useMemo(() => {
    let receita = 0;
    let despesa = 0;

    filteredTransactions.forEach((t) => {
      if (t.type === 'income') receita += safeNumber(t.value, 0);
      else despesa += safeNumber(t.value, 0);
    });

    receita = roundCurrency(receita);
    despesa = roundCurrency(despesa);
    const saldo = roundCurrency(receita - despesa);

    return { receita, despesa, saldo };
  }, [filteredTransactions]);

  const chartData = useMemo(() => {
    if (financeFilter === 'today') {
      const categories: Record<string, { receitas: number; despesas: number }> = {};
      filteredTransactions.forEach((t) => {
        const cat = t.category || 'Geral';
        if (!categories[cat]) categories[cat] = { receitas: 0, despesas: 0 };
        if (t.type === 'income') categories[cat].receitas += t.value;
        else categories[cat].despesas += t.value;
      });
      const data = Object.entries(categories).map(([cat, val]) => ({
        name: cat,
        receitas: Number(val.receitas.toFixed(2)),
        despesas: Number(val.despesas.toFixed(2)),
      }));
      return data.length > 0 ? data : [{ name: 'Sem Movimento', receitas: 0, despesas: 0 }];
    }

    if (financeFilter === 'week') {
      const weekdaysName = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      const dayBuckets: { iso: string; name: string; receitas: number; despesas: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const iso = addDaysLocal(todayStr, -i);
        const [y, m, d] = iso.split('-').map(Number);
        const weekday = new Date(y, m - 1, d, 12, 0, 0).getDay();
        dayBuckets.push({ iso, name: weekdaysName[weekday], receitas: 0, despesas: 0 });
      }
      filteredTransactions.forEach((t) => {
        const iso = toDateIsoPrefix(t.date);
        const bucket = dayBuckets.find((b) => b.iso === iso);
        if (bucket) {
          if (t.type === 'income') bucket.receitas += safeNumber(t.value, 0);
          else bucket.despesas += safeNumber(t.value, 0);
        }
      });
      return dayBuckets.map(({ name, receitas, despesas }) => ({
        name,
        receitas: roundCurrency(receitas),
        despesas: roundCurrency(despesas),
      }));
    }

    if (financeFilter === 'month') {
      const weekly = [
        { name: 'Sem 1', receitas: 0, despesas: 0 },
        { name: 'Sem 2', receitas: 0, despesas: 0 },
        { name: 'Sem 3', receitas: 0, despesas: 0 },
        { name: 'Sem 4', receitas: 0, despesas: 0 },
      ];
      filteredTransactions.forEach((t) => {
        const parts = toDateIsoPrefix(t.date).split('-');
        if (parts.length < 3) return;
        const day = Number(parts[2]);
        const idx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
        if (t.type === 'income') weekly[idx].receitas += safeNumber(t.value, 0);
        else weekly[idx].despesas += safeNumber(t.value, 0);
      });
      return weekly.map((w) => ({
        ...w,
        receitas: roundCurrency(w.receitas),
        despesas: roundCurrency(w.despesas),
      }));
    }

    const monthsPT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const yearData = monthsPT.map((name) => ({ name, receitas: 0, despesas: 0 }));
    filteredTransactions.forEach((t) => {
      const parts = toDateIsoPrefix(t.date).split('-');
      if (parts.length < 2) return;
      const monthIdx = Number(parts[1]) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        if (t.type === 'income') yearData[monthIdx].receitas += safeNumber(t.value, 0);
        else yearData[monthIdx].despesas += safeNumber(t.value, 0);
      }
    });
    return yearData.map((m) => ({
      ...m,
      receitas: roundCurrency(m.receitas),
      despesas: roundCurrency(m.despesas),
    }));
  }, [financeFilter, filteredTransactions, todayStr]);

  const periodSalesOrders = useMemo(
    () =>
      activeOrders.filter(
        (o) => !o.isCancelled && o.status !== 'cancelled' && isDateInFinanceFilter(o.date)
      ),
    [activeOrders, financeFilter, todayStr, oneWeekAgoStr]
  );

  const periodSalesSummary = useMemo(() => {
    const count = periodSalesOrders.length;
    const total = roundCurrency(
      periodSalesOrders.reduce((sum, o) => sum + safeNumber(o.totalValue, 0), 0)
    );
    const averageTicket = count > 0 ? roundCurrency(total / count) : 0;
    return { count, total, averageTicket };
  }, [periodSalesOrders]);

  const quoteConversion = useMemo(() => {
    const totalQuotes = quotes.filter((q) => !q.isDeleted).length;
    const convertedQuotes = quotes.filter((q) => !q.isDeleted && q.status === 'converted').length;
    return Math.round(safeDiv(convertedQuotes, totalQuotes) * 100);
  }, [quotes]);

  const latestReceipts = useMemo(
    () =>
      transactions
        .filter((t) => !t.isDeleted && t.type === 'income')
        .sort((a, b) => toDateIsoPrefix(b.date).localeCompare(toDateIsoPrefix(a.date)))
        .slice(0, 3),
    [transactions]
  );

  const latestPayments = useMemo(
    () =>
      transactions
        .filter((t) => !t.isDeleted && t.type === 'expense')
        .sort((a, b) => toDateIsoPrefix(b.date).localeCompare(toDateIsoPrefix(a.date)))
        .slice(0, 3),
    [transactions]
  );

  return (
    <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-5 transition-colors erp-card-hover">
      {/* Header + Controls (PlanIQ Project Overview style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Visão Geral Financeira & Vendas
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fluxo de caixa, ticket médio e evolução comercial do ateliê
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chart View Switch */}
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/70 dark:border-white/10">
            <button
              type="button"
              onClick={() => setChartView('bars')}
              className={`px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                chartView === 'bars'
                  ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Barras
            </button>
            <button
              type="button"
              onClick={() => setChartView('curve')}
              className={`px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                chartView === 'curve'
                  ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Curva
            </button>
          </div>

          {/* Timeframe Selector */}
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/70 dark:border-white/10 overflow-x-auto no-scrollbar max-w-full">
            {(['today', 'week', 'month', 'year'] as const).map((filter) => {
              const label =
                filter === 'today'
                  ? 'Hoje'
                  : filter === 'week'
                  ? 'Semana'
                  : filter === 'month'
                  ? 'Mês'
                  : 'Ano';
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setFinanceFilter(filter)}
                  className={`px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    financeFilter === filter
                      ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unboxed Clean Metric Strip (60-30-10 discipline, no nested card clutter) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4 pb-4 border-b border-slate-100 dark:border-white/10">
        <div className="min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Receitas</span>
          <AnimatedMetric
            value={financeStats.receita}
            prefix="R$ "
            decimals={2}
            className="text-sm sm:text-base font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 block truncate"
          />
        </div>

        <div className="min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Despesas</span>
          <AnimatedMetric
            value={financeStats.despesa}
            prefix="R$ "
            decimals={2}
            className="text-sm sm:text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 block truncate"
          />
        </div>

        <div className="min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Saldo Período</span>
          <AnimatedMetric
            value={financeStats.saldo}
            prefix="R$ "
            decimals={2}
            className={`text-sm sm:text-base font-bold font-mono tabular-nums block truncate ${
              financeStats.saldo >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          />
        </div>

        <div className="min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Pedidos</span>
          <AnimatedMetric
            value={periodSalesSummary.count}
            className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white block"
          />
        </div>

        <div className="min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Conversão</span>
          <AnimatedMetric
            value={quoteConversion}
            suffix="%"
            className="text-sm sm:text-base font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 block"
          />
        </div>

        <div className="min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Ticket Médio</span>
          <AnimatedMetric
            value={Math.round(periodSalesSummary.averageTicket)}
            prefix="R$ "
            decimals={0}
            className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white block truncate"
          />
        </div>
      </div>

      {/* Main Chart Viewport */}
      <div className="h-48 sm:h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartView === 'bars' ? (
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  fontSize: '12px',
                  borderRadius: '12px',
                  border: '1px solid rgba(148,163,184,0.2)',
                  backgroundColor: 'rgba(15, 23, 42, 0.94)',
                  backdropFilter: 'blur(8px)',
                  color: '#F8FAFC',
                }}
              />
              <Legend verticalAlign="top" height={28} iconType="circle" iconSize={8} />
              <Bar
                name="Receitas"
                dataKey="receitas"
                fill="#10B981"
                radius={[8, 8, 4, 4]}
                barSize={20}
                animationDuration={650}
              />
              <Bar
                name="Despesas"
                dataKey="despesas"
                fill="#CBD5E1"
                radius={[8, 8, 4, 4]}
                barSize={20}
                animationDuration={650}
              />
            </BarChart>
          ) : (
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorReceitasRef" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorDespesasRef" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  fontSize: '12px',
                  borderRadius: '12px',
                  border: '1px solid rgba(148,163,184,0.2)',
                  backgroundColor: 'rgba(15, 23, 42, 0.94)',
                  backdropFilter: 'blur(8px)',
                  color: '#F8FAFC',
                }}
              />
              <Legend verticalAlign="top" height={28} iconType="circle" iconSize={8} />
              <Area
                type="monotone"
                name="Receitas"
                dataKey="receitas"
                stroke="#10B981"
                fill="url(#colorReceitasRef)"
                strokeWidth={2.2}
                animationDuration={650}
              />
              <Area
                type="monotone"
                name="Despesas"
                dataKey="despesas"
                stroke="#6366F1"
                fill="url(#colorDespesasRef)"
                strokeWidth={2}
                animationDuration={650}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Latest Entries Compact Split */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 pt-3 border-t border-slate-100 dark:border-white/10 text-xs">
        <div>
          <h4 className="font-semibold text-[11px] text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-1.5">
            <CheckCircle size={13} className="text-emerald-600 dark:text-emerald-400" />
            <span>Últimos Recebimentos</span>
          </h4>
          <div className="space-y-2">
            {latestReceipts.map((r) => (
              <div
                key={r.id}
                className="flex justify-between items-center gap-3 py-1 border-b border-slate-100/70 dark:border-white/5 last:border-none"
              >
                <span className="text-slate-700 dark:text-slate-300 truncate flex-1 min-w-0 font-medium">
                  {r.contactName}
                </span>
                <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  +R$ {r.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
            {latestReceipts.length === 0 && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Sem recebimentos recentes.
              </p>
            )}
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-[11px] text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-1.5">
            <Clock size={13} className="text-rose-500 dark:text-rose-400" />
            <span>Últimos Pagamentos</span>
          </h4>
          <div className="space-y-2">
            {latestPayments.map((p) => (
              <div
                key={p.id}
                className="flex justify-between items-center gap-3 py-1 border-b border-slate-100/70 dark:border-white/5 last:border-none"
              >
                <span className="text-slate-700 dark:text-slate-300 truncate flex-1 min-w-0 font-medium">
                  {p.notes || p.contactName}
                </span>
                <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                  -R$ {p.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
            {latestPayments.length === 0 && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Sem pagamentos recentes.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
