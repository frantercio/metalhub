import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils';

export const badgeVariants = cva(
  'inline-flex items-center rounded-xl px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-surface-100 text-surface-700',
        secondary: 'bg-surface-100 text-surface-700',
        destructive: 'bg-red-100 text-red-700',
        outline: 'text-surface-700 border border-surface-300',
        success: 'bg-emerald-100 text-emerald-700',
        warning: 'bg-amber-100 text-amber-700',
        info: 'bg-blue-100 text-blue-700',
        brand: 'bg-brand-100 text-brand-700',
      },
      size: {
        default: 'px-2.5 py-0.5',
        sm: 'px-2 py-0.5',
        lg: 'px-3 py-1',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant, size, className }))} {...props} />;
}

export { Badge };