import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger';
}

const badgeVariants: Record<NonNullable<BadgeProps['variant']>, string> = {
  neutral: 'bg-subtle text-ink-muted border-hairline',
  primary: 'bg-brand-primary/10 text-brand-primary border-brand-primary/20',
  accent: 'bg-brand-accent/15 text-[#8A5B17] border-brand-accent/30',
  success: 'bg-status-success/10 text-status-success border-status-success/25',
  warning: 'bg-status-warning/10 text-status-warning border-status-warning/25',
  danger: 'bg-status-danger/10 text-status-danger border-status-danger/25',
};

export function Badge({
  className,
  variant = 'neutral',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}
