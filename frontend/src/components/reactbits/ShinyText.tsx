import type { ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

interface ShinyTextProps {
  children: ReactNode;
  className?: string;
}

/**
 * Adapted from React Bits ShinyText (TS + Tailwind).
 * Applies a subtle specular sweep across eyebrow/badge labels with reduced-motion fallback.
 */
export function ShinyText({ children, className = '' }: ShinyTextProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <span className={`text-violet-300 ${className}`}>{children}</span>;
  }

  return (
    <span
      className={`animate-shiny-sweep inline-block bg-gradient-to-r from-violet-300 via-teal-200 to-violet-300 bg-clip-text text-transparent ${className}`}
    >
      {children}
    </span>
  );
}
