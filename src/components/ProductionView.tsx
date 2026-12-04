import React, { useState } from 'react';
import { useDb } from '../context/DbContext';
import { Order, OrderStatus } from '../types/erp';
import { 
  Play, Check, Calendar, Users, AlertTriangle, ArrowRight, Shield, Archive, 
  Layers, Search, Clock, FileText, CheckCircle2, RotateCcw, GripVertical
} from 'lucide-react';
import { toast } from './Toast';
import { Pagination } from './Pagination';
import { PageHeader, StatCard, Badge, Button, EmptyState, ConfirmDialog } from './ui';
import { MotionReveal } from './ui/MotionPrimitives';
import { motion, AnimatePresence } from 'motion/react';
import { formatDateBR, toDateIsoPrefix, getTodayLocalIso, addDaysLocal, isDateOverdue } from '../utils/date';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';

interface DroppableStageColumnProps {
  status: OrderStatus;
  className: string;
  children: React.ReactNode;
}

const DroppableStageColumn: React.FC<DroppableStageColumnProps> = ({ status, className, children }) => {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={`${className} transition-all ${isOver ? 'ring-2 ring-amber-500/70 bg-amber-50/50 scale-[1.005]' : ''}`}
    >
      {children}
    </div>
  );
};

interface DraggableOrderCardProps {
  orderId: string;
  children: (dragHandleProps: {
    attributes: Record<string, any>;
    listeners: Record<string, any> | undefined;
    isDragging: boolean;
  }) => React.ReactNode;
}

const DraggableOrderCard: React.FC<DraggableOrderCardProps> = ({ orderId, children }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: orderId,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? 'opacity-40 z-30' : ''}
    >
      {children({ attributes, listeners, isDragging })}
    </div>
  );
};

export const ProductionView: React.FC = () => {
  const { orders, updateOrder, settings, products, inventory, cancelOrder } = useDb();
  const [activeTab, setActiveTab] = useState<'kanban' | 'archived'>('kanban');
  const [mobileStageFilter, setMobileStageFilter] = useState<OrderStatus | 'all'>('all');
  const [activeDragOrderId, setActiveDragOrderId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } }),
    useSensor(KeyboardSensor)
  );
  
  // Settings / Assigning Responsible
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [artisanName, setArtisanName] = useState('');
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);

  // Search & Filter state for Archived tab
  const [archiveSearch, setArchiveSearch] = useState('');
  const [archiveFilter, setArchiveFilter] = useState<'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'custom' | 'year'>('monthly');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

  // Active orders: Not soft-deleted (includes cancelled orders so they appear in archive)
  const activeOrders = orders.filter(o => !o.isDeleted);

  // Helper to calculate reserved materials for a specific order
  const getOrderMaterials = (order: Order) => {
    const requirements: Record<string, { name: string; quantity: number; unit: string }> = {};
    order.items.forEach(item => {
      const prod = products.find(p => p.id === item.productId);
      if (prod && prod.composition) {
        prod.composition.forEach(comp => {
          const mat = inventory.find(m => m.id === comp.materialId);
          if (mat) {
            if (!requirements[comp.materialId]) {
              requirements[comp.materialId] = {
                name: mat.name,
                quantity: 0,
                unit: mat.unit
              };
            }
            requirements[comp.materialId].quantity += comp.quantity * item.quantity;
          }
        });
      }
    });
    return Object.values(requirements);
  };

  // Auto-archiving and manual archiving logic helper
  const isOrderArchived = (order: Order): boolean => {
    if (order.isArchived) return true;
    if (order.isCancelled || order.status === 'cancelled') return true;
    if (order.status !== 'completed' || !order.archivedAt) return false;
    const archivedIso = toDateIsoPrefix(order.archivedAt);
    if (!archivedIso) return false;
    return addDaysLocal(archivedIso, 30) < getTodayLocalIso();
  };

  // Main Kanban Lists (Only non-archived, non-deleted orders)
  const kanbanOrders = activeOrders.filter(o => !isOrderArchived(o));
  const archivedOrdersList = activeOrders.filter(o => isOrderArchived(o));

  // The 7 columns order status list
  const stages: { status: OrderStatus; label: string; color: string; bg: string; text: string }[] = [
    { status: 'received', label: 'Pedido Recebido', color: 'border-slate-200', bg: 'bg-slate-50', text: 'text-slate-700' },
    { status: 'approved', label: 'Separação de Materiais', color: 'border-blue-100', bg: 'bg-blue-50/40', text: 'text-blue-700' },
    { status: 'production', label: 'Produção', color: 'border-amber-100', bg: 'bg-amber-50/40', text: 'text-amber-850' },
    { status: 'finishing', label: 'Acabamento', color: 'border-purple-100', bg: 'bg-purple-50/30', text: 'text-purple-700' },
    { status: 'packing', label: 'Embalagem', color: 'border-pink-100', bg: 'bg-pink-50/30', text: 'text-pink-700' },
    { status: 'ready', label: 'Pronto para Entrega', color: 'border-emerald-100', bg: 'bg-emerald-50/30', text: 'text-emerald-700' },
    { status: 'completed', label: 'Concluído', color: 'border-slate-350', bg: 'bg-slate-100/50', text: 'text-slate-800' }
  ];

  const getNextStage = (current: OrderStatus): OrderStatus | null => {
    switch (current) {
      case 'received': return 'approved';
      case 'approved': return 'production';
      case 'production': return 'finishing';
      case 'finishing': return 'packing';
      case 'packing': return 'ready';
      case 'ready': return 'completed';
      default: return null;
    }
  };

  const handleNextStage = (order: Order) => {
    const next = getNextStage(order.status);
    if (next) {
      updateOrder(order.id, { status: next });
      toast.success("Avanço de Etapa", `Pedido ${order.orderNumber} movido para "${stages.find(s => s.status === next)?.label}".`);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragOrderId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragOrderId(null);
    const { active, over } = event;
    if (!over) return;

    const orderId = String(active.id);
    const targetStatus = String(over.id) as OrderStatus;
    const targetStage = stages.find(s => s.status === targetStatus);
    if (!targetStage) return;

    const draggedOrder = kanbanOrders.find(o => o.id === orderId);
    if (!draggedOrder || draggedOrder.status === targetStatus) return;

    updateOrder(draggedOrder.id, { status: targetStatus });
    toast.success(
      "Etapa Atualizada via Drag & Drop",
      `Pedido #${draggedOrder.orderNumber} movido para "${targetStage.label}".`
    );
  };

  const activeDragOrder = activeDragOrderId
    ? kanbanOrders.find(o => o.id === activeDragOrderId) || null
    : null;

  const handleSetResponsible = (orderId: string) => {
    if (!artisanName.trim()) {
      toast.warning("Aviso", "Por favor, digite o nome do artesão.");
      return;
    }
    updateOrder(orderId, { responsible: artisanName });
    toast.success("Sucesso", "Artesão responsável vinculado com sucesso!");
    setEditingOrderId(null);
    setArtisanName('');
  };

  // Dev Tool: Simulation to instantly archive a completed order
  const handleSimulateArchive = (orderId: string) => {
    // Set archivedAt to 31 days ago
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 31);
    updateOrder(orderId, { archivedAt: pastDate.toISOString(), status: 'completed' });
    toast.success("Simulação de Arquivamento", "Pedido retroagido em 31 dias e arquivado automaticamente.");
  };

  // Restore order back to active Completed status
  const handleRestoreFromArchive = (orderId: string) => {
    const target = orders.find(o => o.id === orderId);
    if (target?.isCancelled || target?.status === 'cancelled') {
      toast.warning("Ação Bloqueada", "Pedidos cancelados não podem ser restaurados para a produção.");
      return;
    }
    updateOrder(orderId, { archivedAt: new Date().toISOString(), isArchived: false });
    toast.success("Pedido Restaurado", "O pedido retornou para o fluxo ativo.");
  };

  // Manual archive trigger
  const handleManualArchive = (orderId: string) => {
    updateOrder(orderId, { isArchived: true });
    toast.success("Pedido Arquivado", "Pedido movido para o histórico de arquivados.");
  };

  const archiveYears = React.useMemo(() => {
    const currentYear = String(new Date().getFullYear());
    const years = new Set<string>([currentYear, '2025', '2024']);
    archivedOrdersList.forEach(o => {
      const yr = toDateIsoPrefix(o.archivedAt).slice(0, 4);
      if (/^\d{4}$/.test(yr)) years.add(yr);
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [archivedOrdersList]);

  // Filter archived orders based on rules
  const getFilteredArchivedOrders = () => {
    const todayIso = getTodayLocalIso();
    const currentMonth = todayIso.slice(0, 7);

    return archivedOrdersList.filter(o => {
      // 1. Search Query
      const matchesSearch = 
        o.clientName.toLowerCase().includes(archiveSearch.toLowerCase()) ||
        o.orderNumber.includes(archiveSearch) ||
        o.items.some(item => item.productName.toLowerCase().includes(archiveSearch.toLowerCase()));
      
      if (!matchesSearch) return false;

      // 2. Date/Period Filtering (timezone-safe ISO prefix)
      const archivedIso = toDateIsoPrefix(o.archivedAt || o.date);
      if (!archivedIso) return true;

      switch (archiveFilter) {
        case 'monthly': {
          return archivedIso.startsWith(currentMonth);
        }
        case 'quarterly': {
          return archivedIso >= addDaysLocal(todayIso, -90);
        }
        case 'semiannual': {
          return archivedIso >= addDaysLocal(todayIso, -180);
        }
        case 'annual': {
          return archivedIso >= addDaysLocal(todayIso, -365);
        }
        case 'year': {
          return archivedIso.startsWith(selectedYear);
        }
        case 'custom': {
          if (!customStart) return true;
          const endIso = customEnd || todayIso;
          return archivedIso >= customStart && archivedIso <= endIso;
        }
        default:
          return true;
      }
    });
  };

  const filteredArchived = getFilteredArchivedOrders();

  // Pagination for Archived Orders
  const [archivePage, setArchivePage] = useState(1);
  const [archivePerPage, setArchivePerPage] = useState(8);

  const paginatedArchived = filteredArchived.slice(
    (archivePage - 1) * archivePerPage,
    archivePage * archivePerPage
  );

  // Stats calculations for non-archived tasks on active floor
  const activeCount = kanbanOrders.length;
  const inProductionCount = kanbanOrders.filter(o => o.status === 'production').length;
  const waitingDelivery = kanbanOrders.filter(o => o.status === 'ready').length;
  const completedActive = kanbanOrders.filter(o => o.status === 'completed').length;

  return (
    <div className="space-y-6 select-none font-sans pb-10">
      
      {/* Header with PageHeader component */}
      <PageHeader
        title={activeTab === 'kanban' ? 'Chão de Fábrica & Produção' : 'Histórico de Arquivados'}
        description={
          activeTab === 'kanban'
            ? 'Acompanhamento em tempo real e evolução das etapas de produção e montagem artesanal.'
            : 'Pedidos concluídos ou arquivados manualmente, preservando o histórico de auditoria.'
        }
        actions={
          <div className="w-full sm:w-auto flex items-center gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/60">
            <button
              onClick={() => setActiveTab('kanban')}
              className={`flex-1 sm:flex-none justify-center min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'kanban' 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers size={13} />
              Quadro Kanban
            </button>
            <button
              onClick={() => setActiveTab('archived')}
              className={`flex-1 sm:flex-none justify-center min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'archived' 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Archive size={13} />
              Arquivados ({archivedOrdersList.length})
            </button>
          </div>
        }
      />

      {/* KPI Cards Strip (Only for Kanban Tab) */}
      {activeTab === 'kanban' && (
        <MotionReveal delay={0.04} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            title="Ativos no Fluxo"
            value={activeCount}
            subtitle="Ordens em andamento"
            icon={<Layers size={18} />}
          />
          <StatCard
            title="Em Produção"
            value={inProductionCount}
            subtitle="Na bancada artesanal"
            variant="gold"
            icon={<Play size={18} />}
          />
          <StatCard
            title="Prontos"
            value={waitingDelivery}
            subtitle="Aguardando entrega"
            variant="emerald"
            icon={<CheckCircle2 size={18} />}
          />
          <StatCard
            title="Concluídos"
            value={completedActive}
            subtitle="Finalizados recentemente"
            icon={<Check size={18} />}
          />
        </MotionReveal>
      )}

      {/* Tabs Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'kanban' ? (
          <motion.div
            key="kanban-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Mobile Quick Stage Filter Ribbon (< lg) */}
            <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
              <button
                type="button"
                onClick={() => setMobileStageFilter('all')}
                className={`shrink-0 whitespace-nowrap min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  mobileStageFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Todas ({kanbanOrders.length})
              </button>
              {stages.map(s => {
                const count = kanbanOrders.filter(o => o.status === s.status).length;
                const active = mobileStageFilter === s.status;
                return (
                  <button
                    key={s.status}
                    type="button"
                    onClick={() => setMobileStageFilter(s.status)}
                    className={`shrink-0 whitespace-nowrap min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span>{s.label}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Vertical Kanban Board with 2 Columns per Row + @dnd-kit Drag & Drop */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={() => setActiveDragOrderId(null)}
            >
            <div className="pb-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {stages.map(stage => {
                  const stageOrders = kanbanOrders.filter(o => o.status === stage.status);
                  const hiddenOnMobile = mobileStageFilter !== 'all' && mobileStageFilter !== stage.status;

                  // Priority sorting weight: Urgente > Alta > Média > Baixa
                  const priorityWeight = {
                    'Urgente': 4,
                    'Alta': 3,
                    'Média': 2,
                    'Baixa': 1
                  };
                  const sortedStageOrders = [...stageOrders].sort((a, b) => {
                    const weightA = priorityWeight[a.priority || 'Média'] || 2;
                    const weightB = priorityWeight[b.priority || 'Média'] || 2;
                    return weightB - weightA;
                  });

                  return (
                    <DroppableStageColumn
                      key={stage.status}
                      status={stage.status}
                      className={`${hiddenOnMobile ? 'hidden lg:flex' : 'flex'} rounded-2xl border ${stage.color} ${stage.bg} p-4 sm:p-5 flex-col min-h-[260px] sm:min-h-[300px] shadow-xs`}
                    >
                      {/* Column Header */}
                      <div className="flex justify-between items-center pb-3.5 border-b border-slate-150">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${
                            stage.status === 'received' ? 'bg-slate-400' :
                            stage.status === 'approved' ? 'bg-blue-500' :
                            stage.status === 'production' ? 'bg-amber-500' :
                            stage.status === 'finishing' ? 'bg-purple-500' :
                            stage.status === 'packing' ? 'bg-pink-500' :
                            stage.status === 'ready' ? 'bg-emerald-500' :
                            'bg-slate-700'
                          }`} />
                          <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-wide">{stage.label}</h3>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border border-slate-100 text-slate-600 shadow-2xs">
                          {stageOrders.length}
                        </span>
                      </div>

                      {/* Cards Container */}
                      <div className="flex-1 mt-4 space-y-4 pr-1">
                        {sortedStageOrders.map(order => {
                          return (
                            <DraggableOrderCard key={order.id} orderId={order.id}>
                              {({ attributes, listeners }) => (
                            <div 
                              className="bg-white border border-slate-150 rounded-xl p-3.5 sm:p-4 shadow-sm erp-card-hover transition-all space-y-3 relative group"
                            >
                              {/* Order metadata & Priority dropdown */}
                              <div className="flex justify-between items-center gap-2 flex-wrap bg-slate-50/70 p-2 sm:p-2.5 rounded-xl border border-slate-100">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    {...attributes}
                                    {...listeners}
                                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-amber-700 cursor-grab active:cursor-grabbing rounded-lg touch-none"
                                    title="Arrastar pedido para outra etapa"
                                    aria-label="Arrastar pedido"
                                  >
                                    <GripVertical size={15} />
                                  </button>
                                  <span className="text-[11px] font-bold font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-150/60">
                                    #{order.orderNumber}
                                  </span>
                                </div>
                                
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider hidden min-[380px]:inline">Prioridade:</span>
                                  <select
                                    value={order.priority || 'Média'}
                                    onChange={(e) => {
                                      const newPriority = e.target.value as 'Baixa' | 'Média' | 'Alta' | 'Urgente';
                                      updateOrder(order.id, { priority: newPriority });
                                      toast.success("Prioridade Atualizada", `O pedido ${order.orderNumber} agora é prioridade ${newPriority}.`);
                                    }}
                                    className={`min-h-[30px] px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase font-mono border ${
                                      order.priority === 'Urgente' ? 'bg-red-50 border-red-200 text-red-700 font-extrabold' :
                                      order.priority === 'Alta' ? 'bg-rose-50 border-rose-200 text-rose-700 font-bold' :
                                      order.priority === 'Baixa' ? 'bg-slate-100 border-slate-200 text-slate-600' :
                                      'bg-blue-50 border-blue-200 text-blue-700 font-semibold'
                                    } cursor-pointer focus:outline-none focus:ring-1 focus:ring-slate-400`}
                                  >
                                    <option value="Baixa">Baixa</option>
                                    <option value="Média">Média</option>
                                    <option value="Alta">Alta</option>
                                    <option value="Urgente">Urgente</option>
                                  </select>
                                </div>
                              </div>

                              {/* Products List */}
                              <div className="space-y-1.5 bg-slate-50/35 p-2.5 rounded-lg border border-slate-100/50">
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="flex justify-between items-center gap-2 text-xs font-semibold text-slate-800">
                                    <span className="truncate flex-1 min-w-0">{item.productName}</span>
                                    <span className="text-slate-500 shrink-0 font-mono">x{item.quantity}</span>
                                  </div>
                                ))}
                              </div>

                              {/* Reserved Materials */}
                              {getOrderMaterials(order).length > 0 && (
                                <div className="bg-amber-50/20 border border-amber-100/45 p-2.5 rounded-xl space-y-1">
                                  <span className="text-[9px] uppercase font-bold text-amber-700 block tracking-wide">
                                    Insumos Reservados:
                                  </span>
                                  <div className="grid grid-cols-1 gap-0.5 text-[10px]">
                                    {getOrderMaterials(order).map((mat, idx) => (
                                      <div key={idx} className="flex justify-between items-center gap-2 text-slate-600 font-medium">
                                        <span className="truncate flex-1 min-w-0">✓ {mat.name}</span>
                                        <span className="font-mono tabular-nums text-amber-700 shrink-0">
                                          {mat.quantity.toFixed(1)} {mat.unit}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Client and Metadata */}
                              <div className="text-[11px] space-y-2 text-slate-500 border-t border-slate-100/75 pt-2.5">
                                <p className="font-medium text-slate-700 truncate">
                                  <strong>Cliente:</strong> {order.clientName}
                                </p>
                                <div className="flex flex-wrap gap-x-4 gap-y-1">
                                  <p className="flex items-center gap-1 font-mono text-[10px]">
                                    <Calendar size={11} className="text-slate-400 shrink-0" />
                                    <span className={isDateOverdue(order.dueDate) && order.status !== 'completed' ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                                      Prazo: {formatDateBR(order.dueDate, 'S/D')}
                                    </span>
                                  </p>
                                  <p className="flex items-center gap-1">
                                    <Users size={11} className="text-slate-400 shrink-0" />
                                    <span className="truncate">
                                      Artesão: <strong>{order.responsible || 'Não Atribuído'}</strong>
                                    </span>
                                  </p>
                                </div>
                              </div>

                              {/* Primary advancement or status actions */}
                              <div className="pt-2">
                                {order.status === 'production' && (
                                  editingOrderId === order.id ? (
                                    <div className="p-2.5 bg-amber-50/80 border border-amber-200 rounded-xl space-y-1.5 mb-2 animate-slide-in-up">
                                      <label className="block text-[9px] font-bold uppercase tracking-wider text-amber-900">
                                        Nome do Artesão Responsável:
                                      </label>
                                      <div className="flex gap-1.5">
                                        <input
                                          type="text"
                                          autoFocus
                                          value={artisanName}
                                          onChange={(e) => setArtisanName(e.target.value)}
                                          placeholder="Ex: Rosana Santos"
                                          className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-slate-200 bg-white font-medium focus:outline-none focus:ring-1 focus:ring-amber-500"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSetResponsible(order.id)}
                                          className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 cursor-pointer"
                                        >
                                          Salvar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingOrderId(null)}
                                          className="px-2 py-1 border border-slate-200 rounded-lg text-xs text-slate-500 hover:bg-slate-100 cursor-pointer"
                                        >
                                          ✕
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setEditingOrderId(order.id);
                                        setArtisanName(order.responsible || '');
                                      }}
                                      className="w-full min-h-[36px] text-center py-1.5 border border-amber-200 bg-amber-50/20 hover:bg-amber-50 text-amber-850 rounded-xl text-[10.5px] font-bold cursor-pointer transition-colors mb-2"
                                    >
                                      {order.responsible ? `Artesão: ${order.responsible} (Alterar)` : 'Definir Artesão Responsável'}
                                    </button>
                                  )
                                )}

                                {getNextStage(order.status) ? (
                                  <button
                                    onClick={() => handleNextStage(order)}
                                    className="w-full min-h-[38px] py-2 bg-slate-900 hover:bg-slate-850 text-white font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-xs"
                                  >
                                    <span>Avançar Etapa</span>
                                    <ArrowRight size={12} />
                                  </button>
                                ) : (
                                  <div className="flex flex-col gap-1.5">
                                    <span className="text-[10.5px] font-bold text-emerald-700 flex items-center gap-1 justify-center py-2 bg-emerald-50 border border-emerald-100 rounded-xl">
                                      <CheckCircle2 size={13} /> Concluído
                                    </span>
                                    
                                    {/* Manual Archive Button for Completed Orders */}
                                    <button
                                      onClick={() => handleManualArchive(order.id)}
                                      className="w-full min-h-[38px] py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                                      title="Arquivar pedido concluído manualmente"
                                    >
                                      <Archive size={12} />
                                      <span>Arquivar Pedido</span>
                                    </button>

                                    {/* Simulation shortcut to archive automatically */}
                                    <button
                                      onClick={() => handleSimulateArchive(order.id)}
                                      className="text-[10px] font-mono text-slate-400 hover:text-amber-600 underline cursor-pointer text-center py-1"
                                      title="Simular passagem de 30 dias para forçar arquivamento automático"
                                    >
                                      Simular +30 dias (Arquivar)
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Actions Available in ALL stages: Arquivar & Cancelar */}
                              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-100/75">
                                <button
                                  onClick={() => handleManualArchive(order.id)}
                                  className="min-h-[36px] py-1.5 px-2 bg-slate-50 hover:bg-slate-100 text-slate-650 rounded-xl text-[10.5px] font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5 border border-slate-150"
                                  title="Arquivar pedido preservando histórico"
                                >
                                  <Archive size={12} />
                                  <span>Arquivar</span>
                                </button>

                                <button
                                  onClick={() => setCancelConfirmId(order.id)}
                                  className="min-h-[36px] py-1.5 px-2 bg-rose-550 hover:bg-rose-600 text-white rounded-xl text-[10.5px] font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5 border border-rose-600/10 shadow-2xs"
                                  title="Cancelar pedido com estorno de estoque e financeiro"
                                >
                                  <AlertTriangle size={12} />
                                  <span>Cancelar</span>
                                </button>
                              </div>
                            </div>
                              )}
                            </DraggableOrderCard>
                          );
                        })}

                        {stageOrders.length === 0 && (
                          <div className="flex flex-col items-center justify-center py-8 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-100/35">
                            <Clock size={20} className="text-slate-350" />
                            <p className="text-[10px] text-slate-400 italic mt-1.5">Sem pedidos nesta fase</p>
                          </div>
                        )}
                      </div>
                    </DroppableStageColumn>
                  );
                })}
              </div>
            </div>

              <DragOverlay>
                {activeDragOrder ? (
                  <div className="bg-white border-2 border-amber-500 rounded-xl p-4 shadow-xl w-72 space-y-2 rotate-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold font-mono text-amber-800">#{activeDragOrder.orderNumber}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                        {activeDragOrder.priority || 'Média'}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 truncate">{activeDragOrder.clientName}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {activeDragOrder.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}
                    </p>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </motion.div>
        ) : (
          <motion.div
            key="archived-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Filter Hub */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row gap-3.5 items-center justify-between">
                
                {/* Search */}
                <div className="relative w-full md:w-80">
                  <Search size={15} className="absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={archiveSearch}
                    onChange={(e) => { setArchiveSearch(e.target.value); setArchivePage(1); }}
                    placeholder="Buscar por cliente, pedido ou item..."
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500/10 focus:bg-white text-slate-800"
                  />
                </div>

                {/* Period Select */}
                <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto no-scrollbar pb-1">
                  {(['monthly', 'quarterly', 'semiannual', 'annual', 'year', 'custom'] as const).map(f => {
                    const labels = {
                      monthly: 'Mensal',
                      quarterly: 'Trimestral',
                      semiannual: 'Semestral',
                      annual: 'Anual',
                      year: 'Ano Específico',
                      custom: 'Personalizado'
                    };
                    return (
                      <button
                        key={f}
                        onClick={() => { setArchiveFilter(f); setArchivePage(1); }}
                        className={`shrink-0 whitespace-nowrap min-h-[36px] px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                          archiveFilter === f
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {labels[f]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Filter Option Controls */}
              {archiveFilter === 'year' && (
                <div className="pt-2 border-t border-slate-50 flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Selecione o Ano:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 font-bold"
                  >
                    {archiveYears.map(yr => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </div>
              )}

              {archiveFilter === 'custom' && (
                <div className="pt-3 border-t border-slate-50 flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold">
                    <span>De:</span>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="px-2 py-1 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold">
                    <span>Até:</span>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="px-2 py-1 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Archived Orders List */}
            <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-650 uppercase font-mono tracking-wider">
                  Pedidos Arquivados Encontrados ({filteredArchived.length})
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">
                  Apenas para consultas e relatórios gerenciais
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {paginatedArchived.map(order => (
                  <div 
                    key={order.id} 
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-xs font-extrabold text-slate-800 bg-slate-100 px-2.5 py-1 rounded font-mono border border-slate-200">
                          PEDIDO #{order.orderNumber}
                        </span>
                        <span className="text-xs text-slate-600 font-bold">
                          {order.clientName}
                        </span>
                        <span className="px-2.5 py-0.5 bg-slate-100 text-slate-650 rounded text-[10px] font-bold border border-slate-200">
                          Total: R$ {order.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        {order.isCancelled && (
                          <span className="px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-750 rounded text-[9px] font-bold uppercase font-mono">
                            Cancelado
                          </span>
                        )}
                      </div>

                      {/* Items Row */}
                      <div className="flex flex-wrap gap-2">
                        {order.items.map((it, i) => (
                          <span key={i} className="text-[11px] text-slate-500 font-semibold bg-slate-50 px-2 py-0.5 rounded border border-slate-150">
                            {it.productName} (x{it.quantity})
                          </span>
                        ))}
                      </div>

                      <div className="text-[10px] text-slate-450 flex flex-wrap gap-x-3 gap-y-1">
                        <span>Responsável: <strong>{order.responsible || 'Não atribuído'}</strong></span>
                        <span className="hidden sm:inline">•</span>
                        <span>Prazo original: <strong>{formatDateBR(order.dueDate, 'Sem data')}</strong></span>
                        <span className="hidden sm:inline">•</span>
                        <span>Arquivado em: <strong>{formatDateBR(order.archivedAt, 'Sem data')}</strong></span>
                      </div>
                    </div>

                    {/* Restoration shortcut */}
                    {!(order.isCancelled || order.status === 'cancelled') && (
                      <div className="flex items-center gap-2 w-full md:w-auto">
                        <button
                          onClick={() => handleRestoreFromArchive(order.id)}
                          className="w-full md:w-auto min-h-[38px] px-3.5 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-600 cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <RotateCcw size={13} />
                          Restaurar Ativo
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {filteredArchived.length === 0 && (
                  <div className="p-10 text-center flex flex-col items-center justify-center">
                    <Archive size={32} className="text-slate-300 mb-2" />
                    <p className="text-xs text-slate-400 font-medium italic">Nenhum pedido arquivado encontrado para os filtros selecionados.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Pagination for Archived orders */}
            <Pagination
              currentPage={archivePage}
              totalPages={Math.ceil(filteredArchived.length / archivePerPage)}
              totalItems={filteredArchived.length}
              itemsPerPage={archivePerPage}
              onPageChange={setArchivePage}
              onItemsPerPageChange={(val) => { setArchivePerPage(val); setArchivePage(1); }}
              labelSingular="pedido arquivado"
              labelPlural="pedidos arquivados"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* CANCEL CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(cancelConfirmId)}
        onClose={() => setCancelConfirmId(null)}
        onConfirm={() => {
          if (!cancelConfirmId) return;
          const orderToCancel = orders.find(o => o.id === cancelConfirmId);
          cancelOrder(cancelConfirmId);
          setCancelConfirmId(null);
          toast.success("Pedido Cancelado", `Pedido ${orderToCancel?.orderNumber || ''} cancelado com estorno de estoque.`);
        }}
        title="Confirmar Cancelamento de Pedido"
        description="Deseja realmente cancelar este pedido? Todos os insumos reservados serão estornados ao estoque e os lançamentos no fluxo financeiro serão revertidos."
        confirmText="Sim, Cancelar Pedido"
        variant="danger"
      />

    </div>
  );
};
