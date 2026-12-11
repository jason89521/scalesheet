import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap transition',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-[#3D3730]',
        outline: 'border border-border bg-card text-foreground',
        key: 'bg-[#DBEAFE] text-[#1D4ED8]',
        chord: 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F59E0B]/30',
        destructive: 'bg-[#FEF2F2] text-destructive ring-1 ring-[#E5C9C5]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
