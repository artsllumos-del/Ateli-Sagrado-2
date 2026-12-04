import React, { useState, useMemo } from 'react';
import { useDb } from '../context/DbContext';
import {
  ShoppingBag,
  Package,
  AlertCircle,
  DollarSign,
  ArrowLeft,
  Check,
  ShieldCheck,
  Hammer,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from './Toast';
import { Pagination } from './Pagination';
import { InventoryItem } from '../types/erp';
import { calculatePurchaseNeed, roundCurrency, roundQty, safeNumber } from '../utils/finance';
import {
  EmptyState,
  Button,
  Badge,
  VaultHeader,
  VaultKpiSparkCard,
  VaultKpiGaugeCard,
  VaultSplineChartCard,
  VaultRecommendationCard,
  MotionReveal,
} from './ui';

export interface PurchaseNeed {
  item: InventoryItem;
  required: number;
  available: number;
  shortfall: number;
  totalCost: number;
}

export interface PurchasesViewProps {
  initialFilter?: any;
}

export const PurchasesView: React.FC<PurchasesViewProps> = () => {
  const { inventory, products, orders, productionTasks, adjustStock } = useDb();

  // Screen state: 'list' | 'register_purchase' (zero modals)
  const [activeScreen, setActiveScreen] = useState<'list' | 'register_purchase'>('list');
  const [selectedNeed, setSelectedNeed] = useState<PurchaseNeed | null>(null);

  const [search, setSearch] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('all');
  const [onlyMissingFilter, setOnlyMissingFilter] = useState(false);
  const [chartOffset, setChartOffset] = useState(0);
  const [purchaseQty, setPurchaseQty] = useState<number>(0);
  const [purchaseNotes, setPurchaseNotes] = useState('');

  // 1. Calculate required quantities of each material based on pending production tasks
  const pendingTasks = useMemo(
    () => productionTasks.filter((task) => task.status !== 'done'),
    [productionTasks]
  );

  // Aggregate required product quantities
  const materialRequired = useMemo(() => {
    const productQuantitiesToProduce: Record<string, number> = {};
    pendingTasks.forEach((task) => {
      if (task.orderId) {
        const order = orders.find((o) => o.id === task.orderId);
        if (!order || order.isDeleted || order.isCancelled || order.status === 'cancelled') return;
        const item = order.items.find((i) => i.productId === task.productId);
        if (item) {
          productQuantitiesToProduce[task.productId] =
            (productQuantitiesToProduce[task.productId] || 0) + item.quantity;
        }
      } else {
        productQuantitiesToProduce[task.productId] =
          (productQuantitiesToProduce[task.productId] || 0) + 1;
      }
    });

    const reqMap: Record<string, number> = {};
    Object.keys(productQuantitiesToProduce).forEach((prodId) => {
      const prodQty = productQuantitiesToProduce[prodId];
      const prod = products.find((p) => p.id === prodId);
      if (prod && prod.composition) {
        prod.composition.forEach((comp) => {
          reqMap[comp.materialId] = (reqMap[comp.materialId] || 0) + comp.quantity * prodQty;
        });
      }
    });
    return reqMap;
  }, [pendingTasks, orders, products]);

  // Build full list of MRP evaluations (unfiltered by search for global KPIs)
  const allNeeds: PurchaseNeed[] = useMemo(() => {
    return inventory
      .filter((item) => !item.isDeleted)
      .map((item) => {
        const required = roundQty(materialRequired[item.id] || 0);
        const available = roundQty(
          item.available !== undefined
            ? item.available
            : item.quantity - (item.reserved || 0)
        );
        const { shortfall, totalCost } = calculatePurchaseNeed(
          available,
          item.minQuantity,
          required,
          item.unitValue
        );
        return { item, required, available, shortfall, totalCost };
      })
      .sort((a, b) => b.shortfall - a.shortfall || b.totalCost - a.totalCost);
  }, [inventory, materialRequired]);

  const purchaseNeeds = useMemo(() => {
    return allNeeds.filter((need) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        need.item.name.toLowerCase().includes(q) ||
        (need.item.code || '').toLowerCase().includes(q) ||
        (need.item.supplier || '').toLowerCase().includes(q);
      const matchSupplier =
        selectedSupplier === 'all' || need.item.supplier === selectedSupplier;
      const matchMissing = onlyMissingFilter ? need.shortfall > 0 : true;
      return matchSearch && matchSupplier && matchMissing;
    });
  }, [allNeeds, search, selectedSupplier, onlyMissingFilter]);

  // Pagination state
  const [purchasesPage, setPurchasesPage] = useState(1);
  const [purchasesPerPage, setPurchasesPerPage] = useState(10);

  const paginatedNeeds = purchaseNeeds.slice(
    (purchasesPage - 1) * purchasesPerPage,
    purchasesPage * purchasesPerPage
  );

  const actualMissingNeeds = useMemo(
    () => purchaseNeeds.filter((need) => need.shortfall > 0),
    [purchaseNeeds]
  );

  const totalItemsToBuy = actualMissingNeeds.length;
  const totalEstimatedCost = roundCurrency(
    actualMissingNeeds.reduce((acc, curr) => acc + curr.totalCost, 0)
  );
  const coveredCount = Math.max(0, purchaseNeeds.length - totalItemsToBuy);
  const coveragePercent =
    purchaseNeeds.length > 0 ? Math.round((coveredCount / purchaseNeeds.length) * 100) : 100;
  const shortfallPressurePercent =
    purchaseNeeds.length > 0 ? Math.round((totalItemsToBuy / purchaseNeeds.length) * 100) : 0;

  const suppliers = useMemo(
    () =>
      Array.from(
        new Set(
          inventory
            .filter((i) => !i.isDeleted)
            .map((i) => i.supplier)
            .filter(Boolean)
        )
      ) as string[],
    [inventory]
  );

  // Spline Chart Data: Required vs Available for prioritized items
  const splinePool = useMemo(() => {
    const base = allNeeds.filter((n) => n.shortfall > 0 || n.required > 0);
    return base.length > 0 ? base : allNeeds;
  }, [allNeeds]);

  const splineData = useMemo(() => {
    const slice = splinePool.slice(chartOffset, chartOffset + 6);
    return slice.map((n) => ({
      label: n.item.name.length > 12 ? `${n.item.name.slice(0, 12)}…` : n.item.name,
      primary: Math.max(n.required, n.shortfall),
      secondary: n.available,
    }));
  }, [splinePool, chartOffset]);

  // Supplier Summary
  const supplierSummary = useMemo(() => {
    const map: Record<string, { supplier: string; count: number; cost: number }> = {};
    allNeeds
      .filter((n) => n.shortfall > 0)
      .forEach((n) => {
        const key = n.item.supplier || 'Sem fornecedor';
        if (!map[key]) map[key] = { supplier: key, count: 0, cost: 0 };
        map[key].count += 1;
        map[key].cost = roundCurrency(map[key].cost + n.totalCost);
      });
    return Object.values(map).sort((a, b) => b.cost - a.cost);
  }, [allNeeds]);

  const handleOpenPurchase = (need: PurchaseNeed) => {
    setSelectedNeed(need);
    setPurchaseQty(need.shortfall > 0 ? need.shortfall : 1);
    setPurchaseNotes('Compra de reabastecimento via painel de compras necessárias.');
    setActiveScreen('register_purchase');
  };

  const handleConfirmPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const safeQty = roundQty(Math.max(0, safeNumber(purchaseQty, 0)));
    if (!selectedNeed || safeQty <= 0) {
      toast.error('Quantidade Inválida', 'Informe uma quantidade válida maior que zero.');
      return;
    }

    adjustStock(
      selectedNeed.item.id,
      safeQty,
      purchaseNotes,
      'Compra de Insumo',
      selectedNeed.item.supplier || 'Fornecedor'
    );

    toast.success(
      'Compra Registrada!',
      `Foram adicionadas ${safeQty} ${selectedNeed.item.unit} de ${selectedNeed.item.name}. Despesa lançada no financeiro.`
    );

    setSelectedNeed(null);
    setActiveScreen('list');
  };

  // -------------------------------------------------------------
  // DEDICATED SCREEN: REGISTRAR COMPRA
  // -------------------------------------------------------------
  if (activeScreen === 'register_purchase' && selectedNeed) {
    const totalGasto = purchaseQty * selectedNeed.item.unitValue;

    return (
      <div className="space-y-6 pb-12 font-sans select-none animate-slide-in-up">
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedNeed(null);
                  setActiveScreen('list');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer mb-1"
              >
                <ArrowLeft size={14} />
                Voltar para Compras Necessárias
              </button>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <ShoppingBag className="text-emerald-600" size={22} />
                Registrar Compra de Insumo
              </h2>
              <p className="text-xs text-slate-500">
                Esta ação adicionará saldo físico ao estoque e lançará a despesa correspondente no Fluxo de Caixa.
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedNeed(null);
                setActiveScreen('list');
              }}
              leftIcon={<ArrowLeft size={14} />}
            >
              Cancelar e Voltar
            </Button>
          </div>
        </div>

        <form onSubmit={handleConfirmPurchase} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider block font-mono">
                  Material Selecionado
                </span>
                <h3 className="font-bold text-lg text-slate-900 mt-1">
                  {selectedNeed.item.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                  <span>
                    Código:{' '}
                    <strong className="font-mono text-slate-700">
                      {selectedNeed.item.code || 'S/N'}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Fornecedor:{' '}
                    <strong className="text-slate-700">
                      {selectedNeed.item.supplier || 'Não cadastrado'}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Unidade: <strong className="text-slate-700">{selectedNeed.item.unit}</strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-amber-50/60 border border-amber-200/70 p-4 rounded-xl text-center">
                  <span className="text-[11px] text-amber-800 font-semibold block">
                    Falta Real
                  </span>
                  <span className="text-xl font-bold text-amber-900 font-mono tabular-nums mt-1 block">
                    {selectedNeed.shortfall} {selectedNeed.item.unit}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-xl text-center">
                  <span className="text-[11px] text-slate-500 font-semibold block">
                    Estoque Disponível
                  </span>
                  <span className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1 block">
                    {selectedNeed.available} {selectedNeed.item.unit}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-xl text-center">
                  <span className="text-[11px] text-slate-500 font-semibold block">
                    Custo Unitário
                  </span>
                  <span className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1 block">
                    R$ {selectedNeed.item.unitValue.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Quantidade a Comprar ({selectedNeed.item.unit}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={purchaseQty}
                    onChange={(e) => setPurchaseQty(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-mono tabular-nums font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Observações do Registro de Compra
                  </label>
                  <textarea
                    rows={3}
                    value={purchaseNotes}
                    onChange={(e) => setPurchaseNotes(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 resize-none"
                    placeholder="Ex: Compra urgente para atender o lote de terços de noiva..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
              <h4 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
                <span>Resumo da Operação</span>
                <DollarSign size={18} className="text-emerald-600" />
              </h4>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Insumo:</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {selectedNeed.item.name}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Qtd Comprada:</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {purchaseQty} {selectedNeed.item.unit}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Valor Unitário:</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    R$ {selectedNeed.item.unitValue.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between py-3 text-sm font-bold border-t-2 border-slate-900 text-slate-900">
                  <span>DESPESA TOTAL:</span>
                  <span className="font-mono tabular-nums text-rose-600">
                    R${' '}
                    {totalGasto.toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>

              <div className="pt-3 flex flex-col gap-2.5">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full justify-center bg-[#11161D] hover:bg-slate-800"
                  leftIcon={<Check size={16} className="text-[#84CC16]" />}
                >
                  Confirmar Compra
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelectedNeed(null);
                    setActiveScreen('list');
                  }}
                  className="w-full justify-center"
                >
                  Cancelar e Voltar
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // -------------------------------------------------------------
  // LIST SCREEN (VAULT MODEL)
  // -------------------------------------------------------------
  return (
    <div className="space-y-6 pb-12 font-sans select-none animate-slide-in-up">
      {/* 1. VAULT TOP HEADER */}
      <VaultHeader
        title="Compras Necessárias & MRP"
        subtitle="Planejamento de matérias-primas com base nas reservas e demandas reais do Chão de Fábrica."
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPurchasesPage(1);
        }}
        searchPlaceholder="Buscar material, código ou fornecedor..."
        utilities={
          <button
            type="button"
            onClick={() => {
              setOnlyMissingFilter((prev) => !prev);
              setPurchasesPage(1);
            }}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              onlyMissingFilter
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal size={13} />
            <span>{onlyMissingFilter ? 'Apenas Faltantes' : 'Filtrar Faltantes'}</span>
          </button>
        }
        primaryAction={
          <button
            type="button"
            onClick={() => {
              if (actualMissingNeeds.length > 0) {
                handleOpenPurchase(actualMissingNeeds[0]);
              } else if (purchaseNeeds.length > 0) {
                handleOpenPurchase(purchaseNeeds[0]);
              } else {
                toast.info('Estoque Vazio', 'Cadastre matérias-primas no Estoque primeiro.');
              }
            }}
            className="px-4 py-2 rounded-xl bg-[#11161D] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <ShoppingBag size={14} className="text-[#84CC16]" />
            <span>
              {actualMissingNeeds.length > 0 ? 'Repor Faltante Urgente' : 'Registrar Compra'}
            </span>
          </button>
        }
      />

      {/* 2. VAULT 4-CARD KPI STRIP (Obsidian Anchor + Sparkline + 2 Semi-Circular Gauges) */}
      <MotionReveal>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <VaultKpiSparkCard
          id="purchases-missing"
          variant="obsidian"
          icon={<AlertCircle size={17} />}
          label="Materiais Faltantes"
          value={`${totalItemsToBuy} ${totalItemsToBuy === 1 ? 'item' : 'itens'}`}
          deltaText={
            totalItemsToBuy > 0
              ? `${shortfallPressurePercent}% do catálogo em déficit`
              : '100% da demanda suprida'
          }
          trend={totalItemsToBuy > 0 ? 'down' : 'up'}
          sparkData={
            allNeeds.slice(0, 6).map((n) => n.shortfall).length >= 2
              ? allNeeds.slice(0, 6).map((n) => n.shortfall)
              : [4, 2, 6, 3, 5, totalItemsToBuy]
          }
          onActionClick={() => {
            setOnlyMissingFilter((prev) => !prev);
            setPurchasesPage(1);
          }}
          active={onlyMissingFilter}
          actionTitle="Alternar filtro para materiais faltantes"
        />

        <VaultKpiSparkCard
          id="purchases-cost"
          variant="light"
          icon={<DollarSign size={17} />}
          label="Custo Estimado MRP"
          value={`R$ ${totalEstimatedCost.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          deltaText="Para suprir 100% da produção"
          trend={totalEstimatedCost > 0 ? 'down' : 'up'}
          accentHex="#10B981"
          sparkData={
            actualMissingNeeds.slice(0, 6).map((n) => n.totalCost).length >= 2
              ? actualMissingNeeds.slice(0, 6).map((n) => n.totalCost)
              : [120, 240, 180, 320, 290, totalEstimatedCost || 50]
          }
        />

        <VaultKpiGaugeCard
          id="purchases-coverage"
          icon={<ShieldCheck size={17} />}
          label="Cobertura de Estoque"
          value={`${coveredCount} itens`}
          deltaText={`${coveragePercent}% prontos para produção`}
          trend="up"
          gaugePercent={coveragePercent}
          gaugeTopLabel={`${coveragePercent}%`}
          gaugeBottomLabel="Coberto"
          tone="emerald"
          onActionClick={() => {
            setOnlyMissingFilter(false);
            setSelectedSupplier('all');
            setPurchasesPage(1);
          }}
        />

        <VaultKpiGaugeCard
          id="purchases-tasks"
          icon={<Hammer size={17} />}
          label="Tarefas de Produção"
          value={`${pendingTasks.length}`}
          deltaText={
            pendingTasks.length > 0
              ? 'Ativas no cálculo MRP'
              : 'Nenhuma tarefa pendente'
          }
          trend={shortfallPressurePercent > 25 ? 'down' : 'neutral'}
          gaugePercent={shortfallPressurePercent}
          gaugeTopLabel={`${totalItemsToBuy}`}
          gaugeBottomLabel="Em falta"
          tone={totalItemsToBuy > 0 ? 'rose' : 'indigo'}
        />
      </div>
      </MotionReveal>

      {/* 3. MIDDLE ANALYTICAL & SUPPLIER-TABBED SPLIT ROW */}
      <MotionReveal inView delay={0.04}>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-6">
          <VaultSplineChartCard
            title="Demanda Necessária vs Saldo Disponível"
            subtitle="Comparativo por insumo priorizado para ordens em aberto"
            primaryLabel="Demanda / Falta"
            secondaryLabel="Disponível"
            primaryColor="#84CC16"
            secondaryColor="#94A3B8"
            data={splineData}
            valueFormatter={(v) => `${v}`}
            hasSliceNav={splinePool.length > 6}
            onPrevSlice={() => setChartOffset((prev) => Math.max(0, prev - 4))}
            onNextSlice={() =>
              setChartOffset((prev) =>
                prev + 6 < splinePool.length ? prev + 4 : prev
              )
            }
          />
        </div>

        <div className="xl:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  Filtro por Fornecedor & Fila Rápida
                </h3>
                <p className="text-xs text-slate-500">
                  Selecione um fornecedor para isolar pedidos de compra
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {purchaseNeeds.length} itens
              </span>
            </div>

            {/* Supplier Pill Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setSelectedSupplier('all');
                  setPurchasesPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedSupplier === 'all'
                    ? 'bg-[#11161D] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                Todos
              </button>
              {suppliers.map((sup) => (
                <button
                  key={sup}
                  type="button"
                  onClick={() => {
                    setSelectedSupplier(sup);
                    setPurchasesPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedSupplier === sup
                      ? 'bg-[#11161D] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {sup}
                </button>
              ))}
            </div>

            {/* High-density preview rows (top 5 matching) */}
            <div className="border border-slate-200/80 rounded-xl overflow-hidden divide-y divide-slate-100">
              <div className="hidden sm:grid grid-cols-12 px-3 py-2 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <span className="col-span-5">Insumo</span>
                <span className="col-span-2 text-right">Disp.</span>
                <span className="col-span-2 text-right">Falta</span>
                <span className="col-span-3 text-right">Ação</span>
              </div>
              {purchaseNeeds.slice(0, 5).map((need) => (
                <React.Fragment key={need.item.id}>
                  {/* Mobile Quick Row (< sm) */}
                  <div className="sm:hidden flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs hover:bg-slate-50/70 transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate">{need.item.name}</p>
                      <div className="flex items-center gap-2 text-[10.5px] font-mono tabular-nums mt-0.5">
                        <span className="text-slate-500">Disp: {need.available}</span>
                        <span
                          className={`font-bold ${
                            need.shortfall > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          · Falta: {need.shortfall > 0 ? need.shortfall : '0'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenPurchase(need)}
                      className="px-3 py-2 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      Comprar
                    </button>
                  </div>

                  {/* Desktop Grid Row (>= sm) */}
                  <div className="hidden sm:grid grid-cols-12 items-center px-3 py-2.5 text-xs hover:bg-slate-50/70 transition-colors">
                    <div className="col-span-5 min-w-0 pr-2">
                      <p className="font-semibold text-slate-900 truncate">{need.item.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">
                        {need.item.code || 'S/N'}
                      </p>
                    </div>
                    <div className="col-span-2 text-right font-mono tabular-nums text-slate-700">
                      {need.available}
                    </div>
                    <div
                      className={`col-span-2 text-right font-mono tabular-nums font-bold ${
                        need.shortfall > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {need.shortfall > 0 ? need.shortfall : '0'}
                    </div>
                    <div className="col-span-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenPurchase(need)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                      >
                        Comprar
                      </button>
                    </div>
                  </div>
                </React.Fragment>
              ))}
              {purchaseNeeds.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-400">
                  Nenhum material encontrado para este filtro.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </MotionReveal>

      {/* 4. FULL MRP REQUIREMENTS TABLE */}
      <MotionReveal inView delay={0.05}>
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 bg-slate-50/60 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 tracking-tight">
              Planejamento Completo de Matéria-Prima (MRP)
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              · {purchaseNeeds.length} itens
            </span>
          </div>
          {onlyMissingFilter && (
            <button
              type="button"
              onClick={() => setOnlyMissingFilter(false)}
              className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
            >
              Mostrar todos os materiais
            </button>
          )}
        </div>

        {/* Mobile Cards View (< sm) */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {purchaseNeeds.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Package size={32} className="text-slate-400" />}
                title="Nenhum material pendente"
                description="Não há materiais pendentes de compra para os filtros selecionados."
              />
            </div>
          ) : (
            paginatedNeeds.map((need) => {
              const hasShortfall = need.shortfall > 0;
              return (
                <div
                  key={need.item.id}
                  className={`p-4 space-y-3 ${hasShortfall ? 'bg-amber-50/20' : 'bg-white'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          hasShortfall ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                      />
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 leading-snug">
                          {need.item.name}
                        </h4>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {need.item.code} · {need.item.supplier || 'Sem fornecedor'}
                        </p>
                      </div>
                    </div>

                    <div>
                      {hasShortfall ? (
                        <Badge variant="warning" size="sm">
                          Faltam {need.shortfall} {need.item.unit}
                        </Badge>
                      ) : (
                        <Badge variant="emerald" size="sm">
                          Suficiente
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50/70 p-2.5 rounded-xl text-center border border-slate-200/60">
                    <div>
                      <span className="text-[9px] text-slate-400 font-semibold block">
                        Necessário
                      </span>
                      <span className="text-xs font-mono tabular-nums font-bold text-slate-800 mt-0.5 block">
                        {need.required} {need.item.unit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-semibold block">
                        Disponível
                      </span>
                      <span className="text-xs font-mono tabular-nums font-bold text-slate-800 mt-0.5 block">
                        {need.available} {need.item.unit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-semibold block">
                        Custo Total
                      </span>
                      <span className="text-xs font-mono tabular-nums font-bold text-slate-900 mt-0.5 block">
                        R$ {need.totalCost.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    className="w-full justify-center"
                    onClick={() => handleOpenPurchase(need)}
                    leftIcon={<ShoppingBag size={14} className="text-[#84CC16]" />}
                  >
                    Registrar Compra
                  </Button>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table View (>= sm) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10.5px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Material / Insumo</th>
                <th className="py-3 px-4">Fornecedor</th>
                <th className="py-3 px-4 text-center">Necessário</th>
                <th className="py-3 px-4 text-center">Disponível</th>
                <th className="py-3 px-4 text-center">Status / Falta</th>
                <th className="py-3 px-4 text-right">Custo Est.</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseNeeds.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8">
                    <EmptyState
                      icon={<Package size={32} className="text-slate-400" />}
                      title="Nenhum material pendente"
                      description="Não há materiais com necessidade de compra para os filtros atuais."
                    />
                  </td>
                </tr>
              ) : (
                paginatedNeeds.map((need) => {
                  const hasShortfall = need.shortfall > 0;
                  return (
                    <tr
                      key={need.item.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        hasShortfall ? 'bg-amber-50/15' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              hasShortfall ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              {need.item.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {need.item.code || 'S/N'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {need.item.supplier || (
                          <span className="text-slate-400 italic">Não informado</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums font-medium text-slate-700">
                        {need.required} {need.item.unit}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums font-medium text-slate-700">
                        {need.available} {need.item.unit}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {hasShortfall ? (
                          <Badge variant="warning" size="sm">
                            Faltam {need.shortfall} {need.item.unit}
                          </Badge>
                        ) : (
                          <Badge variant="emerald" size="sm">
                            Suficiente
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        R${' '}
                        {need.totalCost.toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          size="sm"
                          onClick={() => handleOpenPurchase(need)}
                          leftIcon={<ShoppingBag size={13} className="text-[#84CC16]" />}
                        >
                          Comprar
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </MotionReveal>

      <Pagination
        currentPage={purchasesPage}
        totalPages={Math.ceil(purchaseNeeds.length / purchasesPerPage)}
        totalItems={purchaseNeeds.length}
        itemsPerPage={purchasesPerPage}
        onPageChange={setPurchasesPage}
        onItemsPerPageChange={(val) => {
          setPurchasesPerPage(val);
          setPurchasesPage(1);
        }}
        labelSingular="item de compra"
        labelPlural="itens de compra"
      />

      {/* 5. BOTTOM 3-COLUMN ACTIONABLE BENTO (Vault Pattern) */}
      <MotionReveal inView delay={0.05}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Resumo por Fornecedor */}
        <div className="md:col-span-2 lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              Pendências por Fornecedor
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {supplierSummary.length} ativo(s)
            </span>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200/70 rounded-xl overflow-hidden">
            {supplierSummary.slice(0, 4).map((sup) => (
              <button
                key={sup.supplier}
                type="button"
                onClick={() => {
                  if (sup.supplier !== 'Sem fornecedor') {
                    setSelectedSupplier(sup.supplier);
                    setPurchasesPage(1);
                  }
                }}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-slate-50 transition-colors cursor-pointer text-left"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-slate-900 truncate">{sup.supplier}</p>
                  <p className="text-[11px] text-slate-500">
                    {sup.count} {sup.count === 1 ? 'material em falta' : 'materiais em falta'}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-bold text-slate-900 shrink-0">
                  R$ {sup.cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </button>
            ))}
            {supplierSummary.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-400">
                Nenhuma pendência de compra por fornecedor.
              </div>
            )}
          </div>
        </div>

        {/* Center: MRP Recommendation Card */}
        <div className="md:col-span-1 lg:col-span-3">
          <VaultRecommendationCard
            title="Recomendação MRP"
            description={
              totalItemsToBuy > 0
                ? 'Insumos abaixo do mínimo ou exigidos por pedidos na bancada.'
                : 'Todos os materiais estão acima do nível mínimo operacional.'
            }
            metricValue={`${totalItemsToBuy} ${totalItemsToBuy === 1 ? 'Insumo' : 'Insumos'}`}
            metricLabel={`R$ ${totalEstimatedCost.toLocaleString('pt-BR', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}`}
            trendData={allNeeds.slice(0, 6).map((n) => Math.max(1, n.required))}
            primaryLabel="Ver Faltantes"
            onPrimaryClick={() => {
              setOnlyMissingFilter(true);
              setPurchasesPage(1);
            }}
            secondaryLabel="Repor Agora"
            onSecondaryClick={() => {
              if (actualMissingNeeds.length > 0) {
                handleOpenPurchase(actualMissingNeeds[0]);
              } else {
                toast.success('Estoque em Dia', 'Não há itens faltantes no momento.');
              }
            }}
          />
        </div>

        {/* Right: Critical Watchlist */}
        <div className="md:col-span-1 lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              Aguardando Reposição
            </h3>
            <button
              type="button"
              onClick={() => {
                setOnlyMissingFilter(true);
                setPurchasesPage(1);
              }}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
            >
              <span>Ver Todos</span>
              <ArrowRight size={12} />
            </button>
          </div>

          <div className="space-y-2">
            {actualMissingNeeds.slice(0, 4).map((need) => (
              <div
                key={need.item.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200/70 bg-slate-50/40"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {need.item.name}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    Falta: {need.shortfall} {need.item.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenPurchase(need)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-900 hover:text-white text-xs font-semibold text-slate-700 transition-colors cursor-pointer shrink-0"
                >
                  Comprar
                </button>
              </div>
            ))}
            {actualMissingNeeds.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-400">
                Nenhum item crítico aguardando compra.
              </div>
            )}
          </div>
        </div>
      </div>
      </MotionReveal>
    </div>
  );
};
