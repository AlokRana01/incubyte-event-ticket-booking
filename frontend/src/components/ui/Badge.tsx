import type { ReactNode } from 'react';

type BadgeVariant = 'brand' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  brand: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
  secondary: 'bg-teal-500/15 text-teal-300 ring-teal-500/30',
  success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  danger: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  neutral: 'bg-slate-800/80 text-slate-300 ring-slate-700',
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
