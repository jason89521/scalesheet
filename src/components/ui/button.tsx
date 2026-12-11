import * as React from 'react';
import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-semibold whitespace-nowrap transition select-none outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:border-ring active:scale-95 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-[#35312C]',
        outline:
          'border border-input bg-card text-[#3D3730] shadow-xs hover:bg-secondary',
        secondary:
          'border border-border bg-background text-[#4A433B] hover:bg-secondary',
        ghost:
          'text-[#4A433B] hover:bg-secondary hover:text-foreground',
        destructive:
          'border border-[#E5C9C5] bg-[#FDF4F3] text-destructive hover:bg-[#FCE8E6]',
        key:
          'border border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm hover:bg-[#1E40AF]',
        accent:
          'border border-[#B45309] bg-[#B45309] text-white shadow-sm hover:bg-[#92400E]',
      },
      size: {
        default: 'h-11 px-4',
        sm: 'h-9 rounded-lg px-3 text-xs',
        lg: 'h-12 px-5',
        icon: 'h-11 w-11',
        'icon-sm': 'h-9 w-9 rounded-lg',
        'icon-xs': 'h-7 w-7 rounded-md',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends ButtonPrimitive.Props,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <ButtonPrimitive
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
