import React from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AnimatedMetric } from './MotionPrimitives';

/* -------------------------------------------------------------
   1. VAULT HEADER BAR (Search inline + Utility Icons + Primary CTA)
   ------------------------------------------------------------- */
export interface VaultHeaderProps {
  title: string;
  subtitle?: string;
  search?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  utilities?: React.ReactNode;
  primaryAction?: React.ReactNode;
  extraBanner?: React.ReactNode;
}

export const VaultHeader: React.FC<VaultHeaderProps> = ({
  title,
  subtitle,
  search,
  onSearchChange,
  searchPlaceholder = 'Pesquisar aqui...',
  utilities,
  primaryAction,
  extraBanner,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-3.5 pb-3.5 border-b border-slate-200/70">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 sm:truncate max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-2 sm:gap-2.5 w-full lg:w-auto shrink-0">
          {onSearchChange && (
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={search || ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-white/95 pl-9 pr-8 py-2.5 sm:py-2 text-sm sm:text-xs rounded-xl border border-slate-200/90 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 shadow-2xs min-h-[42px] sm:min-h-0"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
                  title="Limpar busca"
                  aria-label="Limpar busca"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}

          {(utilities || primaryAction) && (
            <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
              {utilities && <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">{utilities}</div>}
              {primaryAction}
            </div>
          )}
        </div>
      </div>

      {extraBanner}
    </div>
  );
};

/* -------------------------------------------------------------
   2. VAULT SPARKLINE SVG
   ------------------------------------------------------------- */
export const VaultSparkline: React.FC<{
  values: number[];
  color: string;
  id: string;
  dark?: boolean;
}> = ({ values, color, id, dark = false }) => {
  const safeValues =
    values.length >= 2 && values.some((v) => v !== values[0])
      ? values
      : [14, 24, 19, 34, 28, 42];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = max - min || 1;
  const w = 104;
  const h = 44;
  const pad = 4;

  const coords = safeValues.map((v, idx) => ({
    x: pad + (idx / Math.max(1, safeValues.length - 1)) * (w - pad * 2),
    y: h - pad - ((v - min) / range) * (h - pad * 2),
  }));

  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${h} L ${coords[0].x} ${h} Z`;
  const last = coords[coords.length - 1];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-20 min-[420px]:w-24 sm:w-28 h-10 sm:h-11 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`vault-spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={dark ? 0.42 : 0.26} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#vault-spark-${id})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3.2" fill={color} />
    </svg>
  );
};

/* -------------------------------------------------------------
   3. VAULT KPI SPARK CARD (Dark Obsidian Anchor or Crisp Light)
   ------------------------------------------------------------- */
export interface VaultKpiSparkCardProps {
  id: string;
  label: string;
  value: string | number;
  deltaText: string;
  trend?: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  variant?: 'obsidian' | 'light';
  accentHex?: string;
  sparkData?: number[];
  onActionClick?: () => void;
  actionTitle?: string;
  active?: boolean;
}

export const VaultKpiSparkCard: React.FC<VaultKpiSparkCardProps> = ({
  id,
  label,
  value,
  deltaText,
  trend = 'up',
  icon,
  variant = 'light',
  accentHex = '#84CC16',
  sparkData = [12, 22, 18, 30, 26, 40],
  onActionClick,
  actionTitle,
  active = false,
}) => {
  const isDark = variant === 'obsidian';

  return (
    <div
      onClick={onActionClick}
      role={onActionClick ? 'button' : undefined}
      tabIndex={onActionClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onActionClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onActionClick();
        }
      }}
      className={`group rounded-2xl p-4 sm:p-5 border transition-all duration-180 flex flex-col justify-between min-h-[138px] sm:min-h-[148px] relative overflow-hidden ${
        isDark
          ? 'bg-obsidian-mesh border-white/10 text-white shadow-md glow-lime/40'
          : 'bg-white/95 backdrop-blur-xs border-slate-200/80 text-slate-900 shadow-2xs'
      } ${onActionClick ? 'cursor-pointer erp-card-hover' : ''} ${
        active ? 'ring-2 ring-emerald-500/40 border-emerald-500' : ''
      }`}
    >
      {isDark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-lime-400/15 blur-2xl animate-glow-breathe"
        />
      )}

      <div className="flex items-start justify-between gap-2 relative z-10">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 ${
            isDark
              ? 'bg-[#84CC16] text-slate-950 shadow-[0_0_16px_rgba(132,204,22,0.38)]'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
          }`}
        >
          {icon}
        </div>

        {onActionClick ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onActionClick();
            }}
            title={actionTitle || label}
            aria-label={actionTitle || label}
            className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isDark
                ? 'border-white/15 bg-white/10 text-slate-200 hover:bg-white hover:text-slate-950'
                : 'border-slate-200 bg-slate-50/70 text-slate-500 hover:bg-slate-900 hover:text-white'
            }`}
          >
            <ArrowUpRight size={13} />
          </button>
        ) : (
          <span
            className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
              isDark
                ? 'border-white/10 text-slate-400'
                : 'border-slate-200/70 text-slate-400'
            }`}
            aria-hidden="true"
          >
            <ArrowUpRight size={13} />
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-2 pt-3 relative z-10">
        <div className="min-w-0 flex-1 space-y-1">
          <span
            className={`text-xs font-medium block truncate ${
              isDark ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            {label}
          </span>
          <div
            className={`text-lg min-[420px]:text-xl sm:text-2xl font-bold font-mono tabular-nums tracking-tight truncate ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            <AnimatedMetric value={value} />
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium truncate">
            {trend === 'up' && (
              <ArrowUpRight
                size={12}
                className={isDark ? 'text-[#84CC16] shrink-0' : 'text-emerald-600 shrink-0'}
              />
            )}
            {trend === 'down' && (
              <ArrowDownRight size={12} className="text-rose-500 shrink-0" />
            )}
            <span
              className={`truncate ${
                trend === 'up'
                  ? isDark
                    ? 'text-[#A3E635]'
                    : 'text-emerald-700'
                  : trend === 'down'
                  ? 'text-rose-500'
                  : isDark
                  ? 'text-slate-400'
                  : 'text-slate-500'
              }`}
              title={deltaText}
            >
              {deltaText}
            </span>
          </div>
        </div>

        <VaultSparkline
          id={id}
          values={sparkData}
          color={isDark ? '#84CC16' : accentHex}
          dark={isDark}
        />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------
   4. SEMI-CIRCULAR GAUGE ARC + VAULT GAUGE KPI CARD
   ------------------------------------------------------------- */
export const SemiCircularGauge: React.FC<{
  percentage: number;
  centerTop: string;
  centerBottom: string;
  tone?: 'emerald' | 'rose' | 'amber' | 'indigo';
  id: string;
}> = ({ percentage, centerTop, centerBottom, tone = 'emerald', id }) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const r = 36;
  const cx = 48;
  const cy = 46;
  const halfCircumference = Math.PI * r;
  const dashOffset = halfCircumference * (1 - clamped / 100);

  const gradColors: Record<string, [string, string]> = {
    emerald: ['#A3E635', '#10B981'],
    amber: ['#FBBF24', '#D97706'],
    rose: ['#FDA4AF', '#E11D48'],
    indigo: ['#818CF8', '#4F46E5'],
  };
  const [startColor, endColor] = gradColors[tone] || gradColors.emerald;

  return (
    <div className="relative w-20 min-[420px]:w-24 h-12 sm:h-14 shrink-0 flex items-end justify-center">
      <svg viewBox="0 0 96 54" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={`gauge-grad-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={startColor} />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
        </defs>
        {/* Background track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="9"
          strokeLinecap="round"
        />
        {/* Active arc */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={`url(#gauge-grad-${id})`}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={halfCircumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
        {/* Subtle inner dashed arc detail */}
        <path
          d={`M ${cx - 26} ${cy} A 26 26 0 0 1 ${cx + 26} ${cy}`}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="1"
          strokeDasharray="2 3"
          opacity="0.7"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0.5 text-center leading-none">
        <span className="text-[11px] sm:text-xs font-bold font-mono tabular-nums text-slate-900 block">
          <AnimatedMetric value={centerTop} />
        </span>
        <span className="text-[9px] sm:text-[9.5px] font-medium text-slate-500 block mt-0.5">
          {centerBottom}
        </span>
      </div>
    </div>
  );
};

export interface VaultKpiGaugeCardProps {
  id: string;
  label: string;
  value: string | number;
  deltaText: string;
  trend?: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  gaugePercent: number;
  gaugeTopLabel: string;
  gaugeBottomLabel: string;
  tone?: 'emerald' | 'rose' | 'amber' | 'indigo';
  onActionClick?: () => void;
  actionTitle?: string;
  active?: boolean;
}

export const VaultKpiGaugeCard: React.FC<VaultKpiGaugeCardProps> = ({
  id,
  label,
  value,
  deltaText,
  trend = 'neutral',
  icon,
  gaugePercent,
  gaugeTopLabel,
  gaugeBottomLabel,
  tone = 'emerald',
  onActionClick,
  actionTitle,
  active = false,
}) => {
  const iconToneMap: Record<string, string> = {
    emerald: 'bg-lime-100/80 text-lime-800 border-lime-200/70',
    amber: 'bg-amber-50 text-amber-700 border-amber-200/70',
    rose: 'bg-rose-50 text-rose-700 border-rose-200/70',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  };

  return (
    <div
      onClick={onActionClick}
      role={onActionClick ? 'button' : undefined}
      tabIndex={onActionClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onActionClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onActionClick();
        }
      }}
      className={`group rounded-2xl p-4 sm:p-5 bg-white/95 backdrop-blur-xs border border-slate-200/80 text-slate-900 shadow-2xs transition-all duration-180 flex flex-col justify-between min-h-[138px] sm:min-h-[148px] ${
        onActionClick ? 'cursor-pointer erp-card-hover' : ''
      } ${active ? 'ring-2 ring-emerald-500/40 border-emerald-500' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
            iconToneMap[tone] || iconToneMap.emerald
          }`}
        >
          {icon}
        </div>

        {onActionClick ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onActionClick();
            }}
            title={actionTitle || label}
            aria-label={actionTitle || label}
            className="w-8 h-8 sm:w-7 sm:h-7 rounded-full border border-slate-200 bg-slate-50/70 text-slate-500 hover:bg-slate-900 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <ArrowUpRight size={13} />
          </button>
        ) : (
          <span
            className="w-7 h-7 rounded-full border border-slate-200/70 text-slate-400 flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <ArrowUpRight size={13} />
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-2 pt-3">
        <div className="min-w-0 flex-1 space-y-1">
          <span className="text-xs font-medium text-slate-500 block truncate">
            {label}
          </span>
          <div className="text-lg min-[420px]:text-xl sm:text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900 truncate">
            <AnimatedMetric value={value} />
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium truncate">
            {trend === 'up' && (
              <ArrowUpRight size={12} className="text-emerald-600 shrink-0" />
            )}
            {trend === 'down' && (
              <ArrowDownRight size={12} className="text-rose-500 shrink-0" />
            )}
            <span
              className={`truncate ${
                trend === 'up'
                  ? 'text-emerald-700'
                  : trend === 'down'
                  ? 'text-rose-600'
                  : 'text-slate-500'
              }`}
              title={deltaText}
            >
              {deltaText}
            </span>
          </div>
        </div>

        <SemiCircularGauge
          id={id}
          percentage={gaugePercent}
          centerTop={gaugeTopLabel}
          centerBottom={gaugeBottomLabel}
          tone={tone}
        />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------
   5. VAULT SPLINE AREA CHART CARD
   ------------------------------------------------------------- */
export interface VaultSplineChartPoint {
  label: string;
  primary: number;
  secondary?: number;
}

export interface VaultSplineChartCardProps {
  title: string;
  subtitle?: string;
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  data: VaultSplineChartPoint[];
  valueFormatter?: (val: number) => string;
  onPrevSlice?: () => void;
  onNextSlice?: () => void;
  hasSliceNav?: boolean;
  emptyMessage?: string;
}

export const VaultSplineChartCard: React.FC<VaultSplineChartCardProps> = ({
  title,
  subtitle,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#84CC16',
  secondaryColor = '#CBD5E1',
  data,
  valueFormatter = (v) => v.toLocaleString('pt-BR'),
  onPrevSlice,
  onNextSlice,
  hasSliceNav = false,
  emptyMessage = 'Sem dados suficientes para exibir a curva.',
}) => {
  return (
    <div className="bg-white/95 backdrop-blur-xs border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:pb-4">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 truncate mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center flex-wrap gap-2.5 sm:gap-3 text-[11px] font-medium text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: primaryColor }}
            />
            <span>{primaryLabel}</span>
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: secondaryColor }}
              />
              <span>{secondaryLabel}</span>
            </span>
          )}
          {hasSliceNav && (onPrevSlice || onNextSlice) && (
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={onPrevSlice}
                className="w-8 h-8 sm:w-6 sm:h-6 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 active:scale-95 cursor-pointer"
                title="Anterior"
                aria-label="Fatia anterior"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={onNextSlice}
                className="w-8 h-8 sm:w-6 sm:h-6 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 active:scale-95 cursor-pointer"
                title="Próximo"
                aria-label="Próxima fatia"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {data.length > 0 ? (
        <div className="h-48 sm:h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="vaultSplinePrimary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={primaryColor} stopOpacity={0.34} />
                  <stop offset="95%" stopColor={primaryColor} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="vaultSplineSecondary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={secondaryColor} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={secondaryColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#F1F5F9"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 10.5, fontWeight: 500 }}
                dy={6}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94A3B8', fontSize: 10 }}
                tickFormatter={(v) => valueFormatter(Number(v))}
                width={52}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  return (
                    <div className="bg-[#11161D]/95 backdrop-blur-md text-white px-3 py-2 rounded-xl shadow-lg border border-white/10 text-xs space-y-1">
                      <p className="font-semibold text-slate-300 text-[10px]">
                        {label}
                      </p>
                      {payload.map((entry, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 font-mono tabular-nums"
                        >
                          <span className="text-[11px] text-slate-300">
                            {entry.name}:
                          </span>
                          <span className="font-bold text-white">
                            {valueFormatter(Number(entry.value || 0))}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              {secondaryLabel && (
                <Area
                  type="monotone"
                  dataKey="secondary"
                  name={secondaryLabel}
                  stroke={secondaryColor}
                  strokeWidth={1.75}
                  fill="url(#vaultSplineSecondary)"
                  isAnimationActive={true}
                  animationDuration={650}
                />
              )}
              <Area
                type="monotone"
                dataKey="primary"
                name={primaryLabel}
                stroke={primaryColor}
                strokeWidth={2.5}
                fill="url(#vaultSplinePrimary)"
                activeDot={{ r: 5, fill: primaryColor, stroke: '#11161D', strokeWidth: 2 }}
                isAnimationActive={true}
                animationDuration={750}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-48 sm:h-56 flex items-center justify-center text-xs text-slate-400">
          {emptyMessage}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------
   6. VAULT RECOMMENDATION / ACTION SUMMARY CARD
   ------------------------------------------------------------- */
export interface VaultRecommendationCardProps {
  title: string;
  description: string;
  metricValue: string;
  metricLabel?: string;
  trendData?: number[];
  primaryLabel: string;
  onPrimaryClick: () => void;
  secondaryLabel?: string;
  onSecondaryClick?: () => void;
}

export const VaultRecommendationCard: React.FC<VaultRecommendationCardProps> = ({
  title,
  description,
  metricValue,
  metricLabel,
  trendData = [15, 21, 20, 29, 34, 43],
  primaryLabel,
  onPrimaryClick,
  secondaryLabel,
  onSecondaryClick,
}) => {
  const safeTrend =
    trendData.length >= 2 ? trendData : [12, 18, 22, 28, 35, 42];
  const min = Math.min(...safeTrend);
  const max = Math.max(...safeTrend);
  const range = max - min || 1;
  const w = 220;
  const h = 76;
  const pad = 6;

  const coords = safeTrend.map((v, i) => ({
    x: pad + (i / Math.max(1, safeTrend.length - 1)) * (w - pad * 2),
    y: h - pad - ((v - min) / range) * (h - pad * 2),
  }));

  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${h} L ${coords[0].x} ${h} Z`;

  return (
    <div className="bg-white/95 backdrop-blur-xs border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
            {title}
          </h3>
          {metricLabel && (
            <span className="text-[11px] font-mono font-semibold text-slate-500">
              {metricLabel}
            </span>
          )}
        </div>

        <div className="bg-gradient-to-br from-slate-50/90 to-lime-50/40 border border-slate-100 rounded-xl p-2.5">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-18 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="vaultRecGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#84CC16" stopOpacity={0.34} />
                <stop offset="100%" stopColor="#84CC16" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#vaultRecGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="#65A30D"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900">
          <AnimatedMetric value={metricValue} />
        </div>
      </div>

      <div className="flex flex-col min-[380px]:flex-row items-stretch min-[380px]:items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onPrimaryClick}
          className="flex-1 px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 rounded-xl bg-obsidian-mesh hover:brightness-110 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-xs active:scale-[0.98]"
        >
          {primaryLabel}
        </button>
        {secondaryLabel && onSecondaryClick && (
          <button
            type="button"
            onClick={onSecondaryClick}
            className="flex-1 px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap active:scale-[0.98]"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
};

