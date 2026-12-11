import type { ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

interface GradientTextProps {
  children: ReactNode;
  className?: string;
}

/**
 * Adapted from React Bits GradientText (TS + Tailwind).
 * Renders a restrained brand gradient sweep that pauses cleanly under prefers-reduced-motion.
 */
export function GradientText({ children, className = '' }: GradientTextProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <span
      className={`inline-block bg-gradient-to-r from-violet-400 via-teal-300 to-fuchsia-400 bg-clip-text text-transparent ${
        prefersReducedMotion ? '' : 'animate-gradient-flow'
      } ${className}`}
    >
      {children}
    </span>
  );
}
