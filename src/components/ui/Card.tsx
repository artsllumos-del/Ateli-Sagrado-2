import React from 'react';
import { cn } from '../../lib/utils';
import { AnimatedMetric } from './MotionPrimitives';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  flashlight?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingStyles = {
  none: '',
  sm: 'p-3 sm:p-4',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(({
  children,
  hoverable = false,
  flashlight = false,
  padding = 'md',
  className = '',
  ...props
}, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'bg-white/95 backdrop-blur-xs rounded-2xl border border-[rgba(42,36,32,0.06)] shadow-xs relative',
        flashlight && 'flashlight-card group',
        hoverable && !flashlight && 'erp-card-hover',
        paddingStyles[padding],
        className
      )}
      {...props}
    >
      {flashlight && <div className="flashlight-border" />}
      {children}
    </div>
  );
});

Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 mb-4 ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <h3 className={`text-sm sm:text-base font-bold text-slate-900 tracking-tight flex items-center gap-2 ${className}`} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <p className={`text-xs text-slate-500 mt-0.5 ${className}`} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`space-y-4 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`pt-3 border-t border-slate-100 mt-4 flex flex-wrap items-center justify-end gap-2.5 ${className}`} {...props}>
    {children}
  </div>
);

/* High-efficiency StatCard aligned with Dashboard executive KPI strip */
export interface StatCardProps {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  trend?: {
    value: string | number;
    positive?: boolean;
    label?: string;
  };
  variant?: 'default' | 'gold' | 'emerald' | 'rose' | 'sky' | 'warning';
  onClick?: () => void;
  className?: string;
}

const statVariantStyles = {
  default: 'border-slate-200/80 bg-white/95 text-slate-900',
  gold: 'border-amber-200/80 bg-gradient-to-br from-white via-white to-amber-50/35 text-slate-900',
  warning: 'border-amber-200/80 bg-gradient-to-br from-white via-white to-amber-50/35 text-slate-900',
  emerald: 'border-emerald-200/80 bg-gradient-to-br from-white via-white to-emerald-50/35 text-slate-900',
  rose: 'border-rose-200/80 bg-gradient-to-br from-white via-white to-rose-50/35 text-slate-900',
  sky: 'border-sky-200/80 bg-gradient-to-br from-white via-white to-sky-50/35 text-slate-900',
};

const statIconStyles = {
  default: 'bg-slate-100 text-slate-700',
  gold: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60',
  warning: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60',
  emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60',
  rose: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/60',
  sky: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/60',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  description,
  icon,
  trend,
  variant = 'default',
  onClick,
  className = '',
}) => {
  const effectiveSubtitle = subtitle || description;
  const renderedValue =
    typeof value === 'string' || typeof value === 'number' ? (
      <AnimatedMetric value={value} />
    ) : (
      value
    );

  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl border p-3.5 sm:p-5 shadow-2xs backdrop-blur-xs relative overflow-hidden flex flex-col justify-between transition-all duration-180',
        onClick ? 'cursor-pointer erp-card-hover' : '',
        statVariantStyles[variant] || statVariantStyles.default,
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 ${statIconStyles[variant] || statIconStyles.default}`}>
              {icon}
            </div>
          )}
          <p className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
            {title}
          </p>
        </div>
        {onClick && (
          <span className="w-6 h-6 rounded-full border border-slate-200/80 text-slate-400 flex items-center justify-center shrink-0 text-[10px]">
            ↗
          </span>
        )}
      </div>

      <div className="min-w-0">
        <div className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums truncate">
          {renderedValue}
        </div>
        {effectiveSubtitle && (
          <p className="text-[11px] font-medium text-slate-500 mt-1 truncate">
            {effectiveSubtitle}
          </p>
        )}
      </div>

      {trend && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-xs">
          <span className={`font-semibold font-mono tabular-nums ${trend.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
            {trend.value}
          </span>
          {trend.label && (
            <span className="text-slate-400 truncate">{trend.label}</span>
          )}
        </div>
      )}
    </div>
  );
};
