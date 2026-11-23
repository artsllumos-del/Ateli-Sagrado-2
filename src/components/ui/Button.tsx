import React, { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'destructive'
  | 'success'
  | 'gold'
  | 'subtle';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

export const buttonVariants = cva(
  'inline-flex items-center justify-center font-medium transition-all duration-150 select-none cursor-pointer focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-ink-900 text-white hover:bg-slate-800 active:bg-slate-950 shadow-xs border border-transparent focus-visible:ring-2 focus-visible:ring-ink-900/20',
        secondary:
          'bg-slate-100 text-slate-800 hover:bg-slate-200 active:bg-slate-300 border border-slate-200/60 focus-visible:ring-2 focus-visible:ring-slate-400/20',
        outline:
          'bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 border border-slate-200 shadow-2xs hover:border-slate-300 focus-visible:ring-2 focus-visible:ring-slate-300',
        ghost:
          'bg-transparent text-slate-600 hover:bg-slate-100/80 active:bg-slate-200 focus-visible:ring-2 focus-visible:ring-slate-300',
        danger:
          'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 shadow-xs border border-transparent focus-visible:ring-2 focus-visible:ring-rose-500/20',
        destructive:
          'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 shadow-xs border border-transparent focus-visible:ring-2 focus-visible:ring-rose-500/20',
        success:
          'bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 shadow-xs border border-transparent focus-visible:ring-2 focus-visible:ring-emerald-500/20',
        gold: 'bg-gold-gradient text-stone-950 font-bold hover:brightness-110 active:scale-[0.98] shadow-md border border-gold-400/40 focus-visible:ring-2 focus-visible:ring-gold-500/30',
        subtle:
          'bg-amber-50 text-amber-900 hover:bg-amber-100 active:bg-amber-200/80 border border-amber-200/60 focus-visible:ring-2 focus-visible:ring-amber-400/20',
      },
      size: {
        xs: 'text-[11px] px-2.5 py-1 rounded-lg gap-1.5 min-h-[28px]',
        sm: 'text-xs px-3 py-1.5 rounded-lg gap-1.5 min-h-[32px]',
        md: 'text-xs sm:text-sm px-4 py-2 rounded-xl gap-2 min-h-[40px]',
        lg: 'text-sm px-5 py-2.5 rounded-xl gap-2.5 min-h-[46px]',
        icon: 'h-9 w-9 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      icon,
      fullWidth = false,
      disabled = false,
      className,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const effectiveLeftIcon = leftIcon || icon;
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={cn(
          buttonVariants({ variant, size }),
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {isLoading ? (
          <Loader2
            size={size === 'xs' || size === 'sm' ? 14 : 16}
            className="animate-spin shrink-0"
          />
        ) : effectiveLeftIcon ? (
          <span className="shrink-0 inline-flex items-center">{effectiveLeftIcon}</span>
        ) : null}

        {children && <span className="truncate leading-none">{children}</span>}

        {!isLoading && rightIcon ? (
          <span className="shrink-0 inline-flex items-center">{rightIcon}</span>
        ) : null}
      </button>
    );
  }
);

Button.displayName = 'Button';
