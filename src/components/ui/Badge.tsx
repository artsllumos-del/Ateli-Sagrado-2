import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

export type BadgeVariant =
  | 'neutral'
  | 'success'
  | 'emerald'
  | 'warning'
  | 'danger'
  | 'destructive'
  | 'info'
  | 'gold'
  | 'purple'
  | 'primary'
  | 'secondary';

export type BadgeSize = 'xs' | 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant | string;
  size?: BadgeSize;
  dot?: boolean;
  icon?: React.ReactNode;
  pill?: boolean;
}

export const badgeVariants = cva(
  'inline-flex items-center border select-none whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        neutral: 'bg-slate-100 text-slate-700 border-slate-200/80',
        secondary: 'bg-slate-100 text-slate-700 border-slate-200/80',
        success: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
        emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
        warning: 'bg-amber-50 text-amber-800 border-amber-200/80',
        danger: 'bg-rose-50 text-rose-800 border-rose-200/80',
        destructive: 'bg-rose-50 text-rose-800 border-rose-200/80',
        info: 'bg-sky-50 text-sky-800 border-sky-200/80',
        gold: 'bg-amber-500/10 text-amber-900 border-amber-400/40',
        primary: 'bg-amber-500/10 text-amber-900 border-amber-400/40',
        purple: 'bg-purple-50 text-purple-800 border-purple-200/80',
      },
      size: {
        xs: 'text-[10px] px-1.5 py-0.5 gap-1 leading-tight font-medium',
        sm: 'text-[11px] px-2 py-0.5 gap-1.5 leading-tight font-medium',
        md: 'text-xs px-2.5 py-1 gap-1.5 leading-tight font-semibold',
      },
    },
    defaultVariants: {
      variant: 'neutral',
      size: 'sm',
    },
  }
);

const dotColors: Record<string, string> = {
  neutral: 'bg-slate-500',
  secondary: 'bg-slate-500',
  success: 'bg-emerald-500',
  emerald: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  destructive: 'bg-rose-500',
  info: 'bg-sky-500',
  gold: 'bg-amber-500',
  primary: 'bg-amber-500',
  purple: 'bg-purple-500',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'sm',
  dot = false,
  icon,
  pill = false,
  className,
  ...props
}) => {
  const safeVariant = (variant && variant in dotColors ? variant : 'neutral') as BadgeVariant;

  return (
    <span
      className={cn(
        badgeVariants({ variant: safeVariant, size }),
        pill ? 'rounded-full' : 'rounded-md',
        className
      )}
      {...props}
    >
      {dot && (
        <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[safeVariant])} />
      )}
      {icon && (
        <span className="shrink-0 inline-flex items-center text-current">{icon}</span>
      )}
      <span className="truncate">{children}</span>
    </span>
  );
};
