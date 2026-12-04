import React, { useState, useMemo } from 'react';
import {
  Hammer,
  Clock,
  Play,
  Pause,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Layers,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { Order, OrderStatus, ProductionTask } from '../../types/erp';
import { useDb } from '../../context/DbContext';
import { formatDateBR, getTodayLocalIso, addDaysLocal, toDateIsoPrefix } from '../../utils/date';
import { toast } from '../Toast';
import { AnimatedMetric } from '../ui';

interface DashboardProductionProps {
  onViewChange: (view: string) => void;
  productionTasks?: ProductionTask[];
  pausedTaskIds: string[];
  setPausedTaskIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export const PRODUCTION_STAGES: {
  status: OrderStatus;
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
  text: string;
  badgeBg: string;
  stepNumber: number;
}[] = [
  {
    status: 'received',
    label: 'Pedido Recebido',
    shortLabel: 'Recebido',
    color: 'border-slate-200 dark:border-white/15',
    bg: 'bg-slate-50 dark:bg-white/5',
    text: 'text-slate-700 dark:text-slate-200',
    badgeBg: 'bg-slate-100 dark:bg-white/10',
    stepNumber: 1,
  },
  {
    status: 'approved',
    label: 'Separação de Materiais',
    shortLabel: 'Separação',
    color: 'border-blue-200 dark:border-blue-500/30',
    bg: 'bg-blue-50/50 dark:bg-blue-500/10',
    text: 'text-blue-800 dark:text-blue-300',
    badgeBg: 'bg-blue-100 dark:bg-blue-500/20',
    stepNumber: 2,
  },
  {
    status: 'production',
    label: 'Produção & Montagem',
    shortLabel: 'Montagem',
    color: 'border-amber-200 dark:border-amber-500/30',
    bg: 'bg-amber-50/50 dark:bg-amber-500/10',
    text: 'text-amber-800 dark:text-amber-300',
    badgeBg: 'bg-amber-100 dark:bg-amber-500/20',
    stepNumber: 3,
  },
  {
    status: 'finishing',
    label: 'Acabamento & Polimento',
    shortLabel: 'Acabamento',
    color: 'border-purple-200 dark:border-purple-500/30',
    bg: 'bg-purple-50/40 dark:bg-purple-500/10',
    text: 'text-purple-800 dark:text-purple-300',
    badgeBg: 'bg-purple-100 dark:bg-purple-500/20',
    stepNumber: 4,
  },
  {
    status: 'packing',
    label: 'Embalagem Especial',
    shortLabel: 'Embalagem',
    color: 'border-pink-200 dark:border-pink-500/30',
    bg: 'bg-pink-50/40 dark:bg-pink-500/10',
    text: 'text-pink-800 dark:text-pink-300',
    badgeBg: 'bg-pink-100 dark:bg-pink-500/20',
    stepNumber: 5,
  },
  {
    status: 'ready',
    label: 'Pronto para Entrega',
    shortLabel: 'Pronto',
    color: 'border-emerald-200 dark:border-emerald-500/30',
    bg: 'bg-emerald-50/40 dark:bg-emerald-500/10',
    text: 'text-emerald-800 dark:text-emerald-300',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-500/20',
    stepNumber: 6,
  },
  {
    status: 'completed',
    label: 'Concluído',
    shortLabel: 'Concluído',
    color: 'border-slate-300 dark:border-white/20',
    bg: 'bg-slate-100/60 dark:bg-white/10',
    text: 'text-slate-800 dark:text-slate-200',
    badgeBg: 'bg-slate-200 dark:bg-white/15',
    stepNumber: 7,
  },
];

export const DashboardProduction: React.FC<DashboardProductionProps> = ({
  onViewChange,
  pausedTaskIds,
  setPausedTaskIds,
}) => {
  const { orders, updateOrder } = useDb();

  const activeOrders = useMemo(
    () =>
      (orders || []).filter(
        (o) => !o.isDeleted && !o.isCancelled && o.status !== 'cancelled' && !o.isArchived
      ),
    [orders]
  );

  const [selectedFilter, setSelectedFilter] = useState<'all_active' | OrderStatus>('all_active');
  const [subView, setSubView] = useState<'list' | 'timeline'>('list');
  const [page, setPage] = useState(1);
  const itemsPerPage = 5;

  const getNextStage = (current: OrderStatus): OrderStatus | null => {
    switch (current) {
      case 'received':
        return 'approved';
      case 'approved':
        return 'production';
      case 'production':
        return 'finishing';
      case 'finishing':
        return 'packing';
      case 'packing':
        return 'ready';
      case 'ready':
        return 'completed';
      default:
        return null;
    }
  };

  const getPrevStage = (current: OrderStatus): OrderStatus | null => {
    switch (current) {
      case 'completed':
        return 'ready';
      case 'ready':
        return 'packing';
      case 'packing':
        return 'finishing';
      case 'finishing':
        return 'production';
      case 'production':
        return 'approved';
      case 'approved':
        return 'received';
      default:
        return null;
    }
  };

  const handleNextStage = (order: Order) => {
    const next = getNextStage(order.status);
    if (!next) return;
    const stageIndex = PRODUCTION_STAGES.findIndex((s) => s.status === next);
    const progress = Math.min(
      100,
      Math.round(((stageIndex + 1) / PRODUCTION_STAGES.length) * 100)
    );
    updateOrder(order.id, { status: next, productionProgress: progress });
    const nextLabel = PRODUCTION_STAGES.find((s) => s.status === next)?.label || next;
    toast.success('Avanço de Etapa', `Pedido ${order.orderNumber} movido para "${nextLabel}".`);
  };

  const handlePrevStage = (order: Order) => {
    const prev = getPrevStage(order.status);
    if (!prev) return;
    const stageIndex = PRODUCTION_STAGES.findIndex((s) => s.status === prev);
    const progress = Math.max(
      0,
      Math.round(((stageIndex + 1) / PRODUCTION_STAGES.length) * 100)
    );
    updateOrder(order.id, { status: prev, productionProgress: progress });
    const prevLabel = PRODUCTION_STAGES.find((s) => s.status === prev)?.label || prev;
    toast.info('Retorno de Etapa', `Pedido ${order.orderNumber} retornou para "${prevLabel}".`);
  };

  const handleTogglePause = (orderId: string, orderNumber: string) => {
    const isPaused = pausedTaskIds.includes(orderId);
    if (isPaused) {
      setPausedTaskIds((prev) => prev.filter((pId) => pId !== orderId));
      toast.info('Produção Retomada', `O pedido ${orderNumber} foi retomado na bancada.`);
    } else {
      setPausedTaskIds((prev) => [...prev, orderId]);
      toast.warning('Produção Pausada', `O pedido ${orderNumber} foi pausado temporariamente.`);
    }
  };

  const countByStatus = useMemo(() => {
    const counts: Record<string, number> = {};
    PRODUCTION_STAGES.forEach((s) => {
      counts[s.status] = activeOrders.filter((o) => o.status === s.status).length;
    });
    return counts;
  }, [activeOrders]);

  const totalOrdersCount = activeOrders.length;
  const completedCount = (countByStatus.completed || 0) + (countByStatus.ready || 0);
  const inProductionCount =
    (countByStatus.production || 0) +
    (countByStatus.finishing || 0) +
    (countByStatus.packing || 0);
  const queuedCount = (countByStatus.received || 0) + (countByStatus.approved || 0);
  const inProgressTotal = activeOrders.filter((o) => o.status !== 'completed').length;

  const donePct = totalOrdersCount > 0 ? Math.round((completedCount / totalOrdersCount) * 100) : 0;
  const prodPct = totalOrdersCount > 0 ? Math.round((inProductionCount / totalOrdersCount) * 100) : 0;

  // 32-segment bar matrix (PlanIQ Task Statistics signature)
  const totalTicks = 32;
  const doneTicks =
    totalOrdersCount > 0 ? Math.round((completedCount / totalOrdersCount) * totalTicks) : 0;
  const prodTicks =
    totalOrdersCount > 0 ? Math.round((inProductionCount / totalOrdersCount) * totalTicks) : 0;

  const filteredOrders = useMemo(
    () =>
      activeOrders.filter((o) => {
        if (selectedFilter === 'all_active') return o.status !== 'completed';
        return o.status === selectedFilter;
      }),
    [activeOrders, selectedFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Timeline axis dates (Aivora Project Timeline style)
  const todayStr = getTodayLocalIso();
  const timelineDays = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const iso = addDaysLocal(todayStr, i);
      const [, m, d] = iso.split('-');
      return { iso, label: i === 0 ? 'Hoje' : `${d}/${m}` };
    });
  }, [todayStr]);

  const timelineOrders = useMemo(() => {
    return activeOrders
      .filter((o) => o.status !== 'completed')
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
      .slice(0, 4);
  }, [activeOrders]);

  return (
    <div className="space-y-5 sm:space-y-6 select-none">
      {/* 1. PlanIQ Task Statistics Segmented Bar + Summary Card */}
      <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-5 transition-colors erp-card-hover">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Estatísticas de Produção
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Progresso consolidado das 7 etapas do chão de fábrica
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/70 dark:border-white/10">
              <button
                type="button"
                onClick={() => setSubView('list')}
                className={`px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  subView === 'list'
                    ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Lista Ativa
              </button>
              <button
                type="button"
                onClick={() => setSubView('timeline')}
                className={`px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  subView === 'timeline'
                    ? 'bg-white dark:bg-white/15 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Cronograma
              </button>
            </div>

            <button
              type="button"
              onClick={() => onViewChange('production')}
              className="px-3.5 py-2 sm:py-1.5 bg-slate-900 dark:bg-indigo-500 hover:bg-slate-800 dark:hover:bg-indigo-400 text-white font-semibold text-xs rounded-xl cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Layers size={13} />
              <span>Chão Completo</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

        {/* Big Headline Metric + Dot Legend + 32-Tick Segmented Bar (PlanIQ signature) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
            <div className="flex items-baseline gap-2.5">
              <AnimatedMetric
                value={totalOrdersCount}
                className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white"
              />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                pedidos no fluxo ({inProgressTotal} ativos)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Concluídos ({completedCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Em Produção ({inProductionCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                Fila Inicial ({queuedCount})
              </span>
            </div>
          </div>

          {/* 32-Tick Segmented Matrix */}
          <div
            className="grid gap-[2px] sm:gap-1 h-6 sm:h-7 items-stretch pt-1"
            style={{ gridTemplateColumns: 'repeat(32, minmax(0, 1fr))' }}
            aria-hidden="true"
          >
            {Array.from({ length: totalTicks }).map((_, idx) => {
              let barClass = 'bg-slate-200 dark:bg-white/10';
              if (idx < doneTicks) barClass = 'bg-emerald-500';
              else if (idx < doneTicks + prodTicks) barClass = 'bg-amber-400 dark:bg-indigo-400';
              return <div key={idx} className={`rounded-[2px] sm:rounded-sm transition-colors ${barClass}`} />;
            })}
          </div>

          {/* Two Sub-Progress Strips (PlanIQ In Progress / Completed split) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-2">
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Hammer size={13} className="text-amber-600 dark:text-indigo-400" />
                  Em Montagem & Acabamento
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {prodPct}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 dark:bg-indigo-400 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${prodPct}%` }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400" />
                  Prontos & Entregues
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {donePct}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${donePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Switchable Workspace: Active Orders List (PlanIQ Task List) OR Timeline (Aivora Project Timeline) */}
      <div className="bg-white/95 dark:bg-[#131722]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 rounded-2xl space-y-4 transition-colors erp-card-hover">
        {subView === 'timeline' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Calendar size={15} className="text-emerald-600 dark:text-indigo-400" />
                  Cronograma de Produção (Próximos 7 dias)
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Acompanhamento visual de prazos e etapas das ordens ativas
                </p>
              </div>
            </div>

            {timelineOrders.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
                Nenhum pedido ativo agendado no cronograma.
              </div>
            ) : (
              <>
                {/* Mobile Stacked Timeline Cards (< md) */}
                <div className="space-y-2.5 md:hidden">
                  {timelineOrders.map((order) => {
                    const stageObj =
                      PRODUCTION_STAGES.find((s) => s.status === order.status) ||
                      PRODUCTION_STAGES[0];
                    const progressPct =
                      order.productionProgress ??
                      Math.round((stageObj.stepNumber / PRODUCTION_STAGES.length) * 100);
                    const firstItemName = order.items?.[0]?.productName || 'Artigo Religioso';

                    return (
                      <div
                        key={order.id}
                        onClick={() => onViewChange('production')}
                        className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 active:scale-[0.99] transition-all cursor-pointer space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                                {order.orderNumber}
                              </span>
                              <span className="truncate">{firstItemName}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                              <span className={stageObj.text}>{stageObj.shortLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {order.dueDate
                                  ? `Entrega ${formatDateBR(order.dueDate, 'A definir')}`
                                  : 'Sem prazo'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="w-7 h-7 rounded-full bg-slate-900 dark:bg-indigo-500/20 text-white dark:text-indigo-200 text-[10px] font-bold flex items-center justify-center">
                              {(order.responsible || order.clientName || 'AT')
                                .substring(0, 2)
                                .toUpperCase()}
                            </div>
                            <span className="text-xs font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                              {progressPct}%
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 dark:bg-indigo-400 rounded-full transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop/Tablet 7-Day Gantt Timeline (>= md) */}
                <div className="hidden md:block relative overflow-x-auto pb-2">
                  <div className="min-w-[600px] space-y-3">
                    {/* Vertical Grid Columns + Date Labels */}
                    <div className="grid grid-cols-7 gap-2 border-b border-slate-100 dark:border-white/10 pb-2 text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                      {timelineDays.map((d) => (
                        <div key={d.iso} className="text-center font-medium">
                          {d.label}
                        </div>
                      ))}
                    </div>

                    {/* Timeline Bars */}
                    <div className="space-y-3 pt-1">
                      {timelineOrders.map((order, idx) => {
                        const stageObj =
                          PRODUCTION_STAGES.find((s) => s.status === order.status) ||
                          PRODUCTION_STAGES[0];
                        const progressPct =
                          order.productionProgress ??
                          Math.round((stageObj.stepNumber / PRODUCTION_STAGES.length) * 100);
                        const firstItemName = order.items?.[0]?.productName || 'Artigo Religioso';

                        const dueIso = toDateIsoPrefix(order.dueDate);
                        let colStart = 1;
                        if (dueIso) {
                          const dayIndex = timelineDays.findIndex((d) => d.iso >= dueIso);
                          if (dayIndex > 0) colStart = Math.min(4, Math.max(1, dayIndex));
                        } else {
                          colStart = (idx % 3) + 1;
                        }

                        return (
                          <div key={order.id} className="grid grid-cols-7 gap-2 items-center">
                            <div
                              style={{ gridColumn: `${colStart} / span 4` }}
                              onClick={() => onViewChange('production')}
                              className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 hover:border-emerald-400 dark:hover:border-indigo-400/50 transition-all cursor-pointer flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white truncate">
                                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                    {order.orderNumber}
                                  </span>
                                  <span className="truncate">{firstItemName}</span>
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                                  <span>{stageObj.shortLabel}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {order.dueDate
                                      ? `Entrega ${formatDateBR(order.dueDate, 'A definir')}`
                                      : 'Sem prazo'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-indigo-500/20 text-white dark:text-indigo-200 text-[10px] font-bold flex items-center justify-center">
                                  {(order.responsible || order.clientName || 'AT')
                                    .substring(0, 2)
                                    .toUpperCase()}
                                </div>
                                <span className="text-xs font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                                  {progressPct}%
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Stage Filter Ribbon */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                Lista de Pedidos no Chão de Fábrica
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {filteredOrders.length} registro(s)
              </span>
            </div>

            <div className="overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
              <div className="flex items-center gap-1.5 w-max">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFilter('all_active');
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border whitespace-nowrap ${
                    selectedFilter === 'all_active'
                      ? 'bg-slate-900 dark:bg-indigo-500 text-white border-transparent'
                      : 'bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/10'
                  }`}
                >
                  <span>Todos Ativos</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-80">
                    {inProgressTotal}
                  </span>
                </button>

                {PRODUCTION_STAGES.map((stage) => {
                  const count = countByStatus[stage.status] || 0;
                  const isSelected = selectedFilter === stage.status;
                  return (
                    <button
                      key={stage.status}
                      type="button"
                      onClick={() => {
                        setSelectedFilter(stage.status);
                        setPage(1);
                      }}
                      className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border whitespace-nowrap ${
                        isSelected
                          ? `${stage.bg} ${stage.text} ${stage.color}`
                          : 'bg-white dark:bg-transparent hover:bg-slate-50 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10'
                      }`}
                    >
                      <span>
                        {stage.stepNumber}. {stage.shortLabel}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] opacity-75">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dual Orders List: Mobile Cards (< md) + Desktop Table (>= md) */}
            {paginatedOrders.length === 0 ? (
              <div className="p-8 text-center bg-slate-50/60 dark:bg-white/5 rounded-xl border border-dashed border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 space-y-2">
                <Sparkles size={22} className="mx-auto text-amber-500/70" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Nenhum pedido nesta etapa do chão de fábrica.
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Avance pedidos das etapas anteriores ou cadastre novos pedidos de venda.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile Touch-Friendly Card List (< md) */}
                <div className="space-y-3 md:hidden">
                  {paginatedOrders.map((order) => {
                    const isPaused = pausedTaskIds.includes(order.id);
                    const currentStageObj =
                      PRODUCTION_STAGES.find((s) => s.status === order.status) ||
                      PRODUCTION_STAGES[0];
                    const nextStage = getNextStage(order.status);
                    const nextStageObj = nextStage
                      ? PRODUCTION_STAGES.find((s) => s.status === nextStage)
                      : null;
                    const prevStage = getPrevStage(order.status);
                    const firstItemName = order.items?.[0]?.productName || 'Artigo Religioso';
                    const progressPct =
                      order.productionProgress ??
                      Math.round((currentStageObj.stepNumber / PRODUCTION_STAGES.length) * 100);

                    return (
                      <div
                        key={order.id}
                        className={`p-3.5 rounded-xl border transition-colors space-y-3 ${
                          isPaused
                            ? 'bg-rose-50/40 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/30'
                            : 'bg-slate-50/70 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-white dark:bg-white/10 border border-slate-200/70 dark:border-white/10 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0">
                              {(order.clientName || 'AT').substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                                {firstItemName}
                                {order.items && order.items.length > 1 && (
                                  <span className="text-[11px] text-slate-400 font-normal ml-1">
                                    (+{order.items.length - 1})
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                                <span className="font-mono shrink-0">{order.orderNumber}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{order.clientName}</span>
                              </div>
                            </div>
                          </div>

                          {isPaused ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                              <AlertTriangle size={12} /> Pausado
                            </span>
                          ) : (
                            <span className={`text-[11px] font-semibold shrink-0 ${currentStageObj.text}`}>
                              {currentStageObj.shortLabel}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <Clock size={12} className="shrink-0" />
                          <span className="font-mono tabular-nums shrink-0">
                            {order.dueDate ? formatDateBR(order.dueDate, 'A definir') : 'A definir'}
                          </span>
                          <div className="flex-1 h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden ml-1">
                            <div
                              className="h-full bg-emerald-500 dark:bg-indigo-400 rounded-full transition-all duration-300"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums font-bold text-slate-700 dark:text-slate-200 shrink-0">
                            {progressPct}%
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-white/10">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleTogglePause(order.id, order.orderNumber)}
                              className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                                isPaused
                                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                  : 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10'
                              }`}
                              title={isPaused ? 'Retomar Produção' : 'Pausar Produção'}
                            >
                              {isPaused ? <Play size={13} /> : <Pause size={13} />}
                            </button>

                            {prevStage && (
                              <button
                                type="button"
                                onClick={() => handlePrevStage(order)}
                                className="w-9 h-9 rounded-lg border bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 flex items-center justify-center cursor-pointer transition-colors"
                                title="Retornar etapa"
                              >
                                <RotateCcw size={13} />
                              </button>
                            )}
                          </div>

                          {nextStageObj ? (
                            <button
                              type="button"
                              disabled={isPaused}
                              onClick={() => handleNextStage(order)}
                              className="px-3.5 min-h-[36px] bg-slate-900 dark:bg-indigo-500 hover:bg-slate-800 dark:hover:bg-indigo-400 disabled:opacity-40 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <span>{nextStageObj.shortLabel}</span>
                              <ArrowRight size={12} />
                            </button>
                          ) : (
                            <span className="px-2.5 py-1 text-emerald-700 dark:text-emerald-400 font-semibold text-xs inline-flex items-center gap-1">
                              <CheckCircle2 size={13} /> Concluído
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop High-Density Orders Table (>= md) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-white/10 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                        <th className="py-2.5 pr-3">Pedido / Peça</th>
                        <th className="py-2.5 px-3">Cliente</th>
                        <th className="py-2.5 px-3">Prazo</th>
                        <th className="py-2.5 px-3">Etapa</th>
                        <th className="py-2.5 px-3">Progresso</th>
                        <th className="py-2.5 pl-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs">
                      {paginatedOrders.map((order) => {
                        const isPaused = pausedTaskIds.includes(order.id);
                        const currentStageObj =
                          PRODUCTION_STAGES.find((s) => s.status === order.status) ||
                          PRODUCTION_STAGES[0];
                        const nextStage = getNextStage(order.status);
                        const nextStageObj = nextStage
                          ? PRODUCTION_STAGES.find((s) => s.status === nextStage)
                          : null;
                        const prevStage = getPrevStage(order.status);
                        const firstItemName = order.items?.[0]?.productName || 'Artigo Religioso';
                        const progressPct =
                          order.productionProgress ??
                          Math.round(
                            (currentStageObj.stepNumber / PRODUCTION_STAGES.length) * 100
                          );

                        return (
                          <tr
                            key={order.id}
                            className={`group transition-colors ${
                              isPaused
                                ? 'bg-rose-50/30 dark:bg-rose-500/10'
                                : 'hover:bg-slate-50/70 dark:hover:bg-white/[0.03]'
                            }`}
                          >
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 font-bold text-[11px] flex items-center justify-center shrink-0">
                                  {(order.clientName || 'AT').substring(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[180px]">
                                    {firstItemName}
                                    {order.items && order.items.length > 1 && (
                                      <span className="text-[11px] text-slate-400 font-normal ml-1">
                                        (+{order.items.length - 1})
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                                    {order.orderNumber}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-3 text-slate-600 dark:text-slate-300 truncate max-w-[140px]">
                              {order.clientName}
                            </td>

                            <td className="py-3 px-3 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {order.dueDate ? formatDateBR(order.dueDate, 'A definir') : 'A definir'}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap">
                              {isPaused ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                  <AlertTriangle size={12} /> Pausado
                                </span>
                              ) : (
                                <span className={`text-[11px] font-semibold ${currentStageObj.text}`}>
                                  {currentStageObj.shortLabel}
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2 min-w-[90px]">
                                <div className="flex-1 h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-500 dark:bg-indigo-400 rounded-full transition-all duration-300"
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                                <span className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 w-8 text-right">
                                  {progressPct}%
                                </span>
                              </div>
                            </td>

                            <td className="py-3 pl-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePause(order.id, order.orderNumber)}
                                  className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                                    isPaused
                                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                      : 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                  title={isPaused ? 'Retomar Produção' : 'Pausar Produção'}
                                >
                                  {isPaused ? <Play size={12} /> : <Pause size={12} />}
                                </button>

                                {prevStage && (
                                  <button
                                    type="button"
                                    onClick={() => handlePrevStage(order)}
                                    className="p-1.5 rounded-lg border bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
                                    title="Retornar etapa"
                                  >
                                    <RotateCcw size={12} />
                                  </button>
                                )}

                                {nextStageObj ? (
                                  <button
                                    type="button"
                                    disabled={isPaused}
                                    onClick={() => handleNextStage(order)}
                                    className="px-2.5 py-1.5 bg-slate-900 dark:bg-indigo-500 hover:bg-slate-800 dark:hover:bg-indigo-400 disabled:opacity-40 text-white font-semibold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                    title={`Avançar para ${nextStageObj.label}`}
                                  >
                                    <span>{nextStageObj.shortLabel}</span>
                                    <ArrowRight size={11} />
                                  </button>
                                ) : (
                                  <span className="px-2.5 py-1 text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] inline-flex items-center gap-1">
                                    <CheckCircle2 size={12} /> Concluído
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-white/10 text-xs">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Exibindo {paginatedOrders.length} de {filteredOrders.length} pedidos
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer text-xs flex items-center gap-1"
                  >
                    <ChevronLeft size={13} /> Anterior
                  </button>
                  <span className="text-xs font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200 px-2">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer text-xs flex items-center gap-1"
                  >
                    Próximo <ChevronRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
