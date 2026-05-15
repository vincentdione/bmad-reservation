'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-soft',
        secondary: 'bg-surface-100 text-surface-900 hover:bg-surface-200 active:bg-surface-300',
        outline: 'border-2 border-surface-300 text-surface-700 hover:border-brand-500 hover:text-brand-600',
        ghost: 'text-surface-600 hover:bg-surface-100 hover:text-surface-900',
        danger: 'bg-red-500 text-white hover:bg-red-600',
        luxury: 'bg-accent-gold text-white hover:bg-brand-600 shadow-elevated',
      },
      size: {
        sm: 'h-9 px-4 text-sm',
        md: 'h-11 px-6 text-base',
        lg: 'h-12 px-8 text-lg',
        xl: 'h-14 px-10 text-xl',
      },
      fullWidth: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, children, ...props }, ref) => {
    return (
      <button className={cn(buttonVariants({ variant, size, fullWidth, className }))} ref={ref} {...props}>
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
