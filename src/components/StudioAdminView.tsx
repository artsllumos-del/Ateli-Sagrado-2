'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Scissors,
  Settings,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useDb } from '../context/DbContext';
import { safeStorage } from '../utils/storage';
import type {
  RosaryTemplate,
  StudioBeadShape,
  StudioComponentRole,
  StudioCreation,
  StudioMaterialConfig,
  StudioMaterialFinish,
  StudioRulesConfig,
  StudioTenantConfig,
} from '../types/studio';
import {
  DEFAULT_ROSARY_TEMPLATES,
  DEFAULT_STUDIO_RULES,
} from '../lib/studio/catalogHelpers';
import { processInventoryImage, resolveCorsSafeImageUrl } from '../lib/studio/imageProcessor';
import { toast } from './Toast';
import { MotionReveal } from './ui/MotionPrimitives';

const ROLES: Array<{ id: StudioComponentRole; label: string }> = [
  { id: 'ave_maria', label: 'Conta Ave-Maria' },
  { id: 'pai_nosso', label: 'Conta Pai-Nosso' },
  { id: 'entremeio', label: 'Entremeio / Medalha' },
  { id: 'crucifixo', label: 'Crucifixo / Cruz' },
  { id: 'separador', label: 'Separador / Tulipa' },
  { id: 'fio_corrente', label: 'Fio / Corrente' },
  { id: 'embalagem', label: 'Embalagem' },
];

const FINISHES: Array<{ id: StudioMaterialFinish; label: string }> = [
  { id: 'perola', label: 'Pérola' },
  { id: 'cristal', label: 'Cristal' },
  { id: 'metal_dourado', label: 'Metal Dourado / Ouro 18k' },
  { id: 'metal_prata', label: 'Metal Prata / Níquel' },
  { id: 'metal_envelhecido', label: 'Ouro Velho / Bronze' },
  { id: 'madeira', label: 'Madeira Nobre' },
  { id: 'pedra_natural', label: 'Pedra Natural' },
  { id: 'resina', label: 'Resina' },
  { id: 'cordao', label: 'Cordão / Fio' },
  { id: 'corrente', label: 'Corrente Metálica' },
];

const SHAPES: Array<{ id: StudioBeadShape; label: string }> = [
  { id: 'sphere', label: 'Esfera Lisa' },
  { id: 'faceted', label: 'Facetada' },
  { id: 'baroque', label: 'Barroca' },
  { id: 'oval', label: 'Oval / Arroz' },
  { id: 'cylinder', label: 'Cilíndrica' },
  { id: 'rondelle', label: 'Rondel / Tulipa' },
  { id: 'medal', label: 'Medalha / Entremeio' },
  { id: 'cross', label: 'Crucifixo' },
  { id: 'cord', label: 'Fio / Corrente' },
];

interface AdminInventoryRow {
  id: string;
  code: string;
  name: string;
  category: string;
  quantity: number;
  available: number;
  unit: string;
  status: string;
  imageUrl?: string;
  studioConfig: StudioMaterialConfig;
}

export function StudioAdminView({ onNavigate }: { onNavigate?: (view: string) => void }) {
  const { currentTenant, quotes, convertToOrder, inventory, settings } = useDb();
  const currentTenantId = currentTenant?.id || 'tenant_atelie_sagrado';

  const [tab, setTab] = useState<'materials' | 'templates' | 'rules' | 'creations' | 'share'>('materials');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingBatch, setProcessingBatch] = useState(false);

  const [config, setConfig] = useState<StudioTenantConfig>({
    materials: {},
    templates: DEFAULT_ROSARY_TEMPLATES,
    rules: DEFAULT_STUDIO_RULES,
  });
  const [adminInventory, setAdminInventory] = useState<AdminInventoryRow[]>([]);
  const [creations, setCreations] = useState<StudioCreation[]>([]);
  const [studioQuotes, setStudioQuotes] = useState<any[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);

  const getHeaders = useCallback(() => {
    const token = safeStorage.getItem('as_jwt') || safeStorage.getItem('as_access_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-tenant-id': currentTenantId || 'tenant_atelie_sagrado',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [currentTenantId]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/studio/admin', {
        headers: getHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(
          data.config || {
            materials: {},
            templates: DEFAULT_ROSARY_TEMPLATES,
            rules: DEFAULT_STUDIO_RULES,
          }
        );
        setAdminInventory(Array.isArray(data.inventory) ? data.inventory : []);
        setCreations(Array.isArray(data.creations) ? data.creations : []);
        setStudioQuotes(Array.isArray(data.quotes) ? data.quotes : []);
      }
    } catch {
      // fallback gracefully
    } finally {
      setLoading(false);
    }
  }, [getHeaders]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, inventory.length]);

  const handleUpdateMaterial = async (row: AdminInventoryRow, patch: Partial<StudioMaterialConfig>) => {
    const updatedCfg: StudioMaterialConfig = {
      ...row.studioConfig,
      ...patch,
      inventoryId: row.id,
      updatedAt: new Date().toISOString(),
    };

    setAdminInventory((prev) =>
      prev.map((item) => (item.id === row.id ? { ...item, studioConfig: updatedCfg } : item))
    );

    try {
      const res = await fetch('/api/studio/admin', {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ materialUpdate: updatedCfg }),
      });
      if (res.ok) {
        toast.success('Material atualizado', `${row.name} sincronizado no Studio Virtual.`);
      }
    } catch {
      toast.error('Erro', 'Não foi possível salvar configuração do material.');
    }
  };

  const handleGenerateCutout = async (row: AdminInventoryRow) => {
    if (!row.imageUrl) {
      toast.warning('Sem fotografia', 'Cadastre uma fotografia no Estoque para gerar o recorte.');
      return;
    }
    try {
      const res = await processInventoryImage(row.imageUrl, { maxSize: 360 });
      await handleUpdateMaterial(row, {
        cutoutDataUrl: res.cutoutDataUrl,
        hexColor: row.studioConfig.hexColor || res.dominantHex,
      });
    } catch {
      toast.error('Erro no recorte', 'Não foi possível processar a imagem deste insumo.');
    }
  };

  const handleBatchCutouts = async () => {
    const targets = adminInventory.filter((r) => r.imageUrl && !r.studioConfig.cutoutDataUrl);
    if (targets.length === 0) {
      toast.info('Tudo atualizado', 'Todos os insumos com fotografia já possuem recorte PNG.');
      return;
    }
    setProcessingBatch(true);
    let okCount = 0;
    for (const row of targets) {
      try {
        const res = await processInventoryImage(row.imageUrl!, { maxSize: 360 });
        await handleUpdateMaterial(row, {
          cutoutDataUrl: res.cutoutDataUrl,
          hexColor: row.studioConfig.hexColor || res.dominantHex,
        });
        okCount++;
      } catch {
        // continue
      }
    }
    setProcessingBatch(false);
    toast.success('Recortes gerados', `${okCount} fotografia(s) convertida(s) para o Studio Virtual.`);
  };

  const handleSaveRulesAndTemplates = async (
    nextTemplates: RosaryTemplate[],
    nextRules: StudioRulesConfig
  ) => {
    setSaving(true);
    try {
      const res = await fetch('/api/studio/admin', {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ templates: nextTemplates, rules: nextRules }),
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        toast.success('Configurações salvas', 'Parâmetros do Studio Virtual atualizados.');
      }
    } catch {
      toast.error('Erro', 'Não foi possível salvar configurações do Studio.');
    } finally {
      setSaving(false);
    }
  };

  const studioUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/studio?tenant=${encodeURIComponent(currentTenantId || 'tenant_atelie_sagrado')}`
      : `/studio?tenant=${encodeURIComponent(currentTenantId || 'tenant_atelie_sagrado')}`;

  const mergedQuotes = studioQuotes.length > 0
    ? studioQuotes
    : quotes.filter((q) => !q.isDeleted && q.source === 'studio_virtual');

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <MotionReveal className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-amber-600 shrink-0" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Studio Virtual · Gestão do Ateliê Digital
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Controle materiais habilitados, recortes de fotografias reais, modelos estruturais, visibilidade de preços e orçamentos dos clientes.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadAdminData}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar
          </button>
          <a
            href={`/studio?tenant=${encodeURIComponent(currentTenantId || 'tenant_atelie_sagrado')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Abrir Studio do Cliente
          </a>
        </div>
      </MotionReveal>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-200 pb-3 -mx-1 px-1">
        {[
          { id: 'materials', label: 'Materiais & Recortes', icon: Package },
          { id: 'templates', label: 'Modelos Estruturais', icon: Layers },
          { id: 'rules', label: 'Regras & Precificação', icon: Settings },
          { id: 'creations', label: `Criações & Orçamentos (${creations.length + mergedQuotes.length})`, icon: FileText },
          { id: 'share', label: 'Link Externo do Cliente', icon: ExternalLink },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`shrink-0 whitespace-nowrap min-h-[38px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500">Carregando configurações do Studio...</div>
      ) : tab === 'materials' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900">{adminInventory.length}</strong> insumos sincronizados diretamente do Almoxarifado (estoque único).
            </div>
            <button
              type="button"
              onClick={handleBatchCutouts}
              disabled={processingBatch}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 disabled:opacity-50"
            >
              <Scissors className="w-3.5 h-3.5" />
              {processingBatch ? 'Recortando fotos...' : 'Recortar Todas as Fotos Automaticamente'}
            </button>
          </div>

          {adminInventory.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
              <Package className="w-8 h-8 text-amber-500 mx-auto" />
              <p className="text-sm font-bold text-slate-800">Nenhum insumo cadastrado no estoque</p>
              <p className="text-xs text-slate-500">
                Cadastre contas, crucifixos, entremeios e fios no módulo Estoque para configurá-los aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {adminInventory.map((row) => {
                const cfg = row.studioConfig;
                const thumb = cfg.cutoutDataUrl || resolveCorsSafeImageUrl(row.imageUrl || '');
                return (
                  <div
                    key={row.id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center erp-card-hover"
                  >
                    <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 rounded-xl bg-[#FAF7F2] border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden p-1">
                        {thumb ? (
                          <img src={thumb} alt={row.name} className="w-full h-full object-contain" />
                        ) : (
                          <span
                            className="w-8 h-8 rounded-full border border-black/15"
                            style={{ backgroundColor: cfg.hexColor || '#D4A039' }}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{row.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {row.code} · Disp: <strong className="tabular-nums">{row.available} {row.unit}</strong>
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={cfg.enabled !== false}
                              onChange={(e) => handleUpdateMaterial(row, { enabled: e.target.checked })}
                              className="rounded accent-amber-600"
                            />
                            Ativo no Studio
                          </label>
                          {row.imageUrl && (
                            <button
                              type="button"
                              onClick={() => handleGenerateCutout(row)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 hover:underline"
                            >
                              <Scissors className="w-3 h-3" />
                              {cfg.cutoutDataUrl ? 'Re-recortar' : 'Recortar PNG'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Papel</label>
                        <select
                          value={cfg.role}
                          onChange={(e) =>
                            handleUpdateMaterial(row, { role: e.target.value as StudioComponentRole })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        >
                          {ROLES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Acabamento</label>
                        <select
                          value={cfg.finish}
                          onChange={(e) =>
                            handleUpdateMaterial(row, { finish: e.target.value as StudioMaterialFinish })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        >
                          {FINISHES.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Formato 3D</label>
                        <select
                          value={cfg.shape || 'sphere'}
                          onChange={(e) =>
                            handleUpdateMaterial(row, { shape: e.target.value as StudioBeadShape })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        >
                          {SHAPES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Diâmetro (mm)</label>
                        <input
                          type="number"
                          min={2}
                          max={80}
                          value={cfg.beadSizeMm || 8}
                          onChange={(e) =>
                            handleUpdateMaterial(row, { beadSizeMm: Number(e.target.value) || 8 })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Cor Base</label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={cfg.hexColor || '#D4A039'}
                            onChange={(e) => handleUpdateMaterial(row, { hexColor: e.target.value })}
                            className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={cfg.colorName || ''}
                            onChange={(e) => handleUpdateMaterial(row, { colorName: e.target.value })}
                            placeholder="Cor"
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'templates' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-600">
              Estruturas disponíveis como ponto de partida no Studio Virtual.
            </p>
            <button
              type="button"
              onClick={() => {
                const customTpl: RosaryTemplate = {
                  id: 'tpl_' + Date.now(),
                  name: 'Modelo Personalizado',
                  subtitle: '5 Mistérios · Sob Medida',
                  description: 'Nova estrutura personalizada do ateliê.',
                  decadesCount: 5,
                  avePerDecade: 10,
                  stemAveCount: 3,
                  stemPaiCount: 2,
                  includeSpacers: false,
                  cordMetersPerUnit: 1.8,
                  estimatedMinutes: 45,
                  enabled: true,
                };
                const next = [...config.templates, customTpl];
                setConfig((prev) => ({ ...prev, templates: next }));
                handleSaveRulesAndTemplates(next, config.rules);
              }}
              className="w-full sm:w-auto min-h-[38px] justify-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Modelo
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.templates.map((tpl) => (
              <div key={tpl.id} className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 erp-card-hover">
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={tpl.name}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        templates: prev.templates.map((t) =>
                          t.id === tpl.id ? { ...t, name: e.target.value } : t
                        ),
                      }))
                    }
                    className="font-bold tracking-tight text-base text-slate-900 border-b border-transparent focus:border-amber-500 focus:outline-none flex-1 mr-2"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={tpl.enabled !== false}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          templates: prev.templates.map((t) =>
                            t.id === tpl.id ? { ...t, enabled: e.target.checked } : t
                          ),
                        }))
                      }
                      className="rounded accent-amber-600"
                    />
                    Ativo
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-500">Dezenas</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={tpl.decadesCount}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          templates: prev.templates.map((t) =>
                            t.id === tpl.id ? { ...t, decadesCount: Number(e.target.value) || 5 } : t
                          ),
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500">Fio (m)</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.2}
                      value={tpl.cordMetersPerUnit}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          templates: prev.templates.map((t) =>
                            t.id === tpl.id ? { ...t, cordMetersPerUnit: Number(e.target.value) || 1.8 } : t
                          ),
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500">Tempo (min)</label>
                    <input
                      type="number"
                      min={5}
                      value={tpl.estimatedMinutes}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          templates: prev.templates.map((t) =>
                            t.id === tpl.id ? { ...t, estimatedMinutes: Number(e.target.value) || 45 } : t
                          ),
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={tpl.includeSpacers}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        templates: prev.templates.map((t) =>
                          t.id === tpl.id ? { ...t, includeSpacers: e.target.checked } : t
                        ),
                      }))
                    }
                    className="rounded accent-amber-600"
                  />
                  Incluir tulipas / separadores nos mistérios
                </label>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveRulesAndTemplates(config.templates, config.rules)}
              className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar Modelos Estruturais'}
            </button>
          </div>
        </div>
      ) : tab === 'rules' ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-5 max-w-3xl">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Regras de Personalização & Visibilidade de Preço
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {[
              { key: 'enabled', label: 'Studio Virtual habilitado para clientes externos' },
              { key: 'showPrices', label: 'Exibir preço estimado calculado pelo motor do ERP' },
              { key: 'allowCustomEngraving', label: 'Permitir gravação / nome personalizado' },
              { key: 'allowPerDecadeCustomization', label: 'Permitir personalizar contas ou dezenas individuais' },
              { key: 'requireLoginToSave', label: 'Exigir cadastro/login do cliente para salvar criação' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean((config.rules as any)[item.key])}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      rules: { ...prev.rules, [item.key]: e.target.checked },
                    }))
                  }
                  className="rounded accent-amber-600"
                />
                <span className="font-medium text-slate-800">{item.label}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Margem padrão (%)</label>
              <input
                type="number"
                min={10}
                max={80}
                value={config.rules.defaultMarginPercent}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    rules: { ...prev.rules, defaultMarginPercent: Number(e.target.value) || 55 },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Valor Hora Artesanal (R$)</label>
              <input
                type="number"
                min={1}
                value={config.rules.defaultLaborHourlyRate}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    rules: {
                      ...prev.rules,
                      defaultLaborHourlyRate: Number(e.target.value) || settings.laborHourlyRate || 30,
                    },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Máx. caracteres na gravação</label>
              <input
                type="number"
                min={5}
                max={100}
                value={config.rules.maxEngravingChars}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    rules: { ...prev.rules, maxEngravingChars: Number(e.target.value) || 36 },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mensagem de boas-vindas no Studio Virtual
            </label>
            <textarea
              rows={2}
              value={config.rules.atelierWelcomeMessage}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  rules: { ...prev.rules, atelierWelcomeMessage: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveRulesAndTemplates(config.templates, config.rules)}
            className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            {saving ? 'Salvando...' : 'Salvar Regras do Studio'}
          </button>
        </div>
      ) : tab === 'creations' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Criações dos Clientes ({creations.length})
            </h3>
            {creations.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma criação salva pelos clientes ainda.</p>
            ) : (
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
                {creations.map((cr) => (
                  <div
                    key={cr.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/40"
                  >
                    <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 shrink-0 overflow-hidden flex items-center justify-center">
                      {cr.previewImageUrl ? (
                        <img src={cr.previewImageUrl} alt={cr.name} className="w-full h-full object-contain" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-amber-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{cr.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {cr.clientName || 'Visitante'} · {cr.templateName}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[11px]">
                        <a
                          href={`/studio?share=${encodeURIComponent(cr.shareSlug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-amber-700 hover:underline inline-flex items-center gap-1"
                        >
                          Ver Vitrine <ExternalLink className="w-3 h-3" />
                        </a>
                        {cr.estimatedPrice !== undefined && (
                          <span className="text-slate-600 tabular-nums">
                            {cr.estimatedPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Solicitações de Orçamento via Studio ({mergedQuotes.length})
            </h3>
            {mergedQuotes.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum orçamento originado pelo Studio Virtual ainda.</p>
            ) : (
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
                {mergedQuotes.map((q) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{q.clientName}</p>
                        <p className="text-[11px] text-slate-500">
                          {q.quoteNumber || q.id} · Status: <strong>{q.status}</strong>
                        </p>
                      </div>
                      <span className="text-xs font-bold text-slate-900 tabular-nums shrink-0">
                        {Number(q.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {q.status !== 'converted' && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = convertToOrder(q.id);
                            if (res.success) {
                              toast.success('Convertido em Pedido', 'Pedido gerado e insumos deduzidos do estoque.');
                              loadAdminData();
                            } else {
                              toast.error('Falha na conversão', res.error || 'Verifique estoque no ERP.');
                            }
                          }}
                          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Converter em Pedido
                        </button>
                      )}
                      {onNavigate && (
                        <button
                          type="button"
                          onClick={() => onNavigate('quotes')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Abrir em Orçamentos
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 max-w-2xl space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Link Exclusivo para Clientes Externos
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Compartilhe este endereço no Instagram, WhatsApp ou site do ateliê. Os clientes montam seus terços em 2D/3D usando o acervo real do seu estoque e solicitam orçamento sem acessar nenhum dado administrativo do ERP.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              readOnly
              value={studioUrl}
              className="w-full sm:flex-1 sm:min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-800"
            />
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(studioUrl).catch(() => {});
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="w-full sm:w-auto min-h-[40px] justify-center inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copiado' : 'Copiar Link'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
