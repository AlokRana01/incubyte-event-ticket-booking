import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { LoadingSpinner } from './LoadingSpinner';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-violet-600 text-white hover:bg-violet-500 hover:shadow-md hover:shadow-violet-950/50 focus-visible:ring-violet-400 shadow-xs',
  secondary:
    'bg-teal-600 text-white hover:bg-teal-500 hover:shadow-md hover:shadow-teal-950/50 focus-visible:ring-teal-400 shadow-xs',
  outline:
    'border border-[#2e2249] bg-[#140c28] text-slate-200 hover:border-violet-400/50 hover:bg-[#1b1135] hover:text-white focus-visible:ring-violet-400',
  danger:
    'bg-rose-600 text-white hover:bg-rose-500 hover:shadow-md hover:shadow-rose-950/50 focus-visible:ring-rose-400 shadow-xs',
  ghost:
    'bg-transparent text-slate-300 hover:bg-white/10 hover:text-white focus-visible:ring-violet-400',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || isLoading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060010] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {isLoading && <LoadingSpinner size="sm" aria-hidden />}
      {children}
    </button>
  );
}
