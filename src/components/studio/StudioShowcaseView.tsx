'use client';

import React, { useState } from 'react';
import jsPDF from 'jspdf';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileText,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  StudioAtelierPublicInfo,
  StudioBomItem,
  StudioClientAccount,
  StudioCreation,
  StudioPersonalization,
  StudioRosarySlots,
} from '../../types/studio';
import { resolveCorsSafeImageUrl } from '../../lib/studio/imageProcessor';

interface StudioShowcaseViewProps {
  atelier: StudioAtelierPublicInfo;
  creationName: string;
  templateId: string;
  templateName: string;
  slots: StudioRosarySlots;
  personalization: StudioPersonalization;
  previewImageUrl: string;
  bom: StudioBomItem[];
  allStockSufficient: boolean;
  missingMaterials: Array<{ name: string; required: number; available: number; unit: string }>;
  estimatedPrice?: number;
  estimatedWeightG: number;
  compositionDescription: string;
  showPrices: boolean;
  savedCreation: StudioCreation | null;
  client: StudioClientAccount | null;
  clientToken: string | null;
  onBackToEditor: () => void;
  onExportGlb: () => Promise<void>;
  onExportHtml: () => Promise<void>;
  onQuoteCreated: (quote: any, creation: StudioCreation) => void;
}

const ROLE_LABELS: Record<string, string> = {
  crucifixo: 'Crucifixo',
  entremeio: 'Entremeio / Medalha',
  pai_nosso: 'Contas do Pai-Nosso',
  ave_maria: 'Contas da Ave-Maria',
  separador: 'Separadores Decorativos',
  fio_corrente: 'Fio / Corrente Base',
  embalagem: 'Embalagem',
};

export function StudioShowcaseView({
  atelier,
  creationName,
  templateId,
  templateName,
  slots,
  personalization,
  previewImageUrl,
  bom,
  allStockSufficient,
  missingMaterials,
  estimatedPrice,
  estimatedWeightG,
  compositionDescription,
  showPrices,
  savedCreation,
  client,
  clientToken,
  onBackToEditor,
  onExportGlb,
  onExportHtml,
  onQuoteCreated,
}: StudioShowcaseViewProps) {
  const [quantity, setQuantity] = useState(1);
  const [guestName, setGuestName] = useState(client?.name || '');
  const [guestEmail, setGuestEmail] = useState(client?.email || '');
  const [guestPhone, setGuestPhone] = useState(client?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [exportingGlb, setExportingGlb] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [quoteSuccess, setQuoteSuccess] = useState<{ id: string; date: string; total?: number } | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const shareUrl =
    typeof window !== 'undefined' && savedCreation?.shareSlug
      ? `${window.location.origin}/studio?share=${savedCreation.shareSlug}`
      : '';

  const handleCopyShare = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2400);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.setFontSize(18);
    doc.text(atelier.companyName || 'Ateliê Sagrado', 16, 20);
    doc.setFontSize(11);
    doc.setTextColor(107, 98, 88);
    doc.text('Vitrine Digital · Ficha de Criação Personalizada', 16, 27);

    doc.setDrawColor(212, 160, 57);
    doc.line(16, 31, 194, 31);

    doc.setTextColor(42, 36, 32);
    doc.setFontSize(15);
    doc.text(creationName, 16, 42);
    doc.setFontSize(10);
    doc.text(`Estrutura: ${templateName}`, 16, 49);
    doc.text(`Peso estimado: ${estimatedWeightG.toFixed(1)} g`, 16, 55);
    if (showPrices && estimatedPrice !== undefined) {
      doc.text(
        `Valor unitário estimado: ${estimatedPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
        16,
        61
      );
    }

    let y = 72;
    if (previewImageUrl && previewImageUrl.startsWith('data:image/png')) {
      try {
        doc.addImage(previewImageUrl, 'PNG', 16, y, 76, 76);
        y += 82;
      } catch {
        // ignore if image unreadable
      }
    }

    doc.setFontSize(11);
    doc.text('Composição de Materiais Reais do Ateliê', 16, y);
    y += 7;
    doc.setFontSize(9.5);
    bom.forEach((item) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(
        `• ${ROLE_LABELS[item.role] || item.role}: ${item.name} (${item.code}) — ${item.quantity} ${item.unit}`,
        18,
        y
      );
      y += 6;
    });

    if (personalization.engravingText || personalization.occasion || personalization.dedicationNote) {
      y += 5;
      doc.setFontSize(11);
      doc.text('Personalizações', 16, y);
      y += 6;
      doc.setFontSize(9.5);
      if (personalization.engravingText) {
        doc.text(`• Gravação / Identificação: "${personalization.engravingText}"`, 18, y);
        y += 6;
      }
      if (personalization.occasion) {
        doc.text(`• Ocasião / Intenção: ${personalization.occasion}`, 18, y);
        y += 6;
      }
      if (personalization.dedicationNote) {
        doc.text(`• Observação: ${personalization.dedicationNote}`, 18, y);
        y += 6;
      }
    }

    doc.save(`${creationName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-vitrine.pdf`);
  };

  const handleRequestQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (clientToken) {
        headers.Authorization = `Bearer ${clientToken}`;
      }
      const res = await fetch('/api/studio/quotes', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          tenantId: atelier.tenantId,
          creationId: savedCreation?.id,
          name: creationName,
          templateId,
          slots,
          personalization,
          previewImageUrl,
          quantity,
          clientName: client?.name || guestName,
          clientEmail: client?.email || guestEmail,
          clientPhone: client?.phone || guestPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuoteError(data.message || 'Não foi possível enviar o pedido de orçamento.');
        return;
      }
      setQuoteSuccess(data.quote);
      onQuoteCreated(data.quote, data.creation);
    } catch {
      setQuoteError('Erro de comunicação ao solicitar orçamento.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalEstimated =
    showPrices && estimatedPrice !== undefined ? Number((estimatedPrice * quantity).toFixed(2)) : undefined;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToEditor}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E6DFD3] text-sm font-medium text-[#2A2420] hover:border-[#D4A039]"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Edição
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {shareUrl && (
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E6DFD3] text-xs font-semibold text-[#2A2420] hover:border-[#D4A039]"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Link Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#B8862A]" />
                  Compartilhar Vitrine
                </>
              )}
            </button>
          )}
          <button
            type="button"
            disabled={exportingGlb}
            onClick={async () => {
              setExportingGlb(true);
              try {
                await onExportGlb();
              } finally {
                setExportingGlb(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E6DFD3] text-xs font-semibold text-[#2A2420] hover:border-[#D4A039] disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#B8862A]" />
            {exportingGlb ? 'Gerando .GLB...' : 'Baixar 3D (.GLB)'}
          </button>
          <button
            type="button"
            disabled={exportingHtml}
            onClick={async () => {
              setExportingHtml(true);
              try {
                await onExportHtml();
              } finally {
                setExportingHtml(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E6DFD3] text-xs font-semibold text-[#2A2420] hover:border-[#D4A039] disabled:opacity-60"
          >
            <FileCode2 className="w-3.5 h-3.5 text-[#B8862A]" />
            {exportingHtml ? 'Gerando .HTML...' : 'Baixar Visor 3D (.HTML)'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E6DFD3] text-xs font-semibold text-[#2A2420] hover:border-[#D4A039]"
          >
            <FileText className="w-3.5 h-3.5 text-[#B8862A]" />
            Baixar Ficha PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E6DFD3] overflow-hidden shadow-xs">
          <div className="aspect-square bg-[#FAF7F2] flex items-center justify-center p-6 border-b border-[#E6DFD3]">
            {previewImageUrl ? (
              <img
                src={previewImageUrl}
                alt={creationName}
                className="w-full h-full object-contain rounded-xl"
              />
            ) : (
              <div className="text-center space-y-2 text-[#6B6258]">
                <Sparkles className="w-10 h-10 mx-auto text-[#D4A039]" />
                <p className="text-sm font-medium">Pré-visualização da Criação</p>
              </div>
            )}
          </div>
          <div className="p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#8A6E43]">
              <span>{templateName}</span>
              <span className="tabular-nums">{estimatedWeightG.toFixed(1)} g</span>
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#2A2420]">{creationName}</h1>
            <p className="text-sm text-[#6B6258] leading-relaxed">{compositionDescription}</p>

            {(personalization.engravingText || personalization.occasion || personalization.dedicationNote) && (
              <div className="pt-3 border-t border-[#E6DFD3] space-y-1.5 text-xs">
                {personalization.engravingText && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6B6258]">Gravação / Identificação:</span>
                    <span className="font-semibold text-[#2A2420]">&ldquo;{personalization.engravingText}&rdquo;</span>
                  </div>
                )}
                {personalization.occasion && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6B6258]">Ocasião / Intenção:</span>
                    <span className="font-semibold text-[#2A2420]">{personalization.occasion}</span>
                  </div>
                )}
                {personalization.dedicationNote && (
                  <div className="text-[#6B6258] bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E6DFD3]">
                    {personalization.dedicationNote}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-white border border-[#E6DFD3] p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#2A2420]">
                  Componentes Reais Selecionados
                </h2>
                <p className="text-xs text-[#6B6258]">
                  Insumos oficiais do acervo do {atelier.companyName} verificados em tempo real
                </p>
              </div>
              {showPrices && estimatedPrice !== undefined && (
                <div className="text-right">
                  <span className="block text-[11px] text-[#6B6258]">Valor unitário estimado</span>
                  <span className="font-serif text-2xl font-bold text-[#2A2420] tabular-nums">
                    {estimatedPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {bom.map((item) => {
                const thumb = item.cutoutUrl || resolveCorsSafeImageUrl(item.imageUrl || '');
                return (
                  <div
                    key={`${item.materialId}-${item.role}`}
                    className={`flex items-center gap-3 p-3 rounded-xl border ${
                      item.isStockSufficient === false
                        ? 'border-red-200 bg-red-50/50'
                        : 'border-[#E6DFD3] bg-[#FAF7F2]/60'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-white border border-[#E6DFD3] flex items-center justify-center shrink-0 overflow-hidden p-1">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Sparkles className="w-4 h-4 text-[#D4A039]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] uppercase tracking-wider font-semibold text-[#8A6E43]">
                        {ROLE_LABELS[item.role] || item.role}
                      </span>
                      <p className="text-sm font-semibold text-[#2A2420] truncate">{item.name}</p>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6B6258] tabular-nums">
                        <span>
                          {item.quantity} {item.unit}
                        </span>
                        <span
                          className={
                            item.isStockSufficient === false
                              ? 'text-red-700 font-semibold'
                              : 'text-emerald-700 font-medium'
                          }
                        >
                          {item.isStockSufficient === false
                            ? `Disp: ${item.availableStock ?? 0}`
                            : 'Disponível'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E6DFD3] p-6 shadow-xs">
            {quoteSuccess ? (
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="font-semibold text-sm">Solicitação de Orçamento Registrada!</h3>
                    <p className="text-xs leading-relaxed">
                      Código do orçamento: <strong className="tabular-nums">{quoteSuccess.id}</strong>. Os materiais da sua composição foram reservados para análise pela equipe do {atelier.companyName}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onBackToEditor}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-medium text-[#2A2420] hover:border-[#D4A039]"
                >
                  Criar Outro Modelo
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestQuote} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#2A2420]">
                      Solicitar Orçamento Personalizado
                    </h3>
                    <p className="text-xs text-[#6B6258]">
                      A reserva dos insumos só é efetuada após o envio desta solicitação ao ateliê.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-[#6B6258]">Quantidade:</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value || '1', 10)))}
                      className="w-20 px-2.5 py-1.5 rounded-xl border border-[#E6DFD3] text-sm font-semibold text-[#2A2420] tabular-nums"
                    />
                  </div>
                </div>

                {!allStockSufficient && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
                    <div className="flex items-center gap-2 font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Estoque insuficiente para confirmar esta composição
                    </div>
                    {missingMaterials.map((m) => (
                      <div key={m.name} className="pl-6">
                        • {m.name}: necessário {m.required} {m.unit}, disponível {m.available} {m.unit}
                      </div>
                    ))}
                  </div>
                )}

                {!client && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#2A2420] mb-1">Seu nome</label>
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Nome completo"
                        className="w-full px-3 py-2 rounded-xl border border-[#E6DFD3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2A2420] mb-1">E-mail</label>
                      <input
                        type="email"
                        required
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        placeholder="seu@email.com"
                        className="w-full px-3 py-2 rounded-xl border border-[#E6DFD3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2A2420] mb-1">WhatsApp</label>
                      <input
                        type="tel"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        placeholder="(11) 99999-9999"
                        className="w-full px-3 py-2 rounded-xl border border-[#E6DFD3] text-sm"
                      />
                    </div>
                  </div>
                )}

                {quoteError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {quoteError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div>
                    {totalEstimated !== undefined ? (
                      <>
                        <span className="block text-[11px] text-[#6B6258]">
                          Total estimado ({quantity} {quantity === 1 ? 'peça' : 'peças'})
                        </span>
                        <span className="font-serif text-xl font-bold text-[#2A2420] tabular-nums">
                          {totalEstimated.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-[#6B6258]">
                        Valor final calculado sob consulta pela equipe do ateliê.
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !allStockSufficient || bom.length === 0}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4A039] hover:bg-[#B8862A] text-white text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Enviando solicitação...' : 'Solicitar Orçamento'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
