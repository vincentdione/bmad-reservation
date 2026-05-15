import { cn } from '@/lib/utils/cn';
import type { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'interactive';
}

export function Card({ className, variant = 'default', children, ...props }: CardProps) {
  const variants = {
    default: 'bg-white border border-surface-200 rounded-2xl shadow-soft',
    elevated: 'bg-white rounded-2xl shadow-elevated',
    interactive:
      'bg-white border border-surface-200 rounded-2xl shadow-card hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer transition-all duration-300',
  };

  return (
    <div className={cn(variants[variant], className)} {...props}>
      {children}
    </div>
  );
}
