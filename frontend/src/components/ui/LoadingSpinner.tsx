import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
  'aria-hidden'?: boolean;
}

const SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export function LoadingSpinner({
  size = 'md',
  label = 'Loading',
  className = '',
  'aria-hidden': ariaHidden,
}: LoadingSpinnerProps) {
  return (
    <span
      role={ariaHidden ? undefined : 'status'}
      aria-label={ariaHidden ? undefined : label}
      aria-hidden={ariaHidden}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <Loader2 className={`animate-spin text-current ${SIZE_CLASSES[size]}`} />
    </span>
  );
}
