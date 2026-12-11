import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

interface AnimatedContentProps {
  children: ReactNode;
  distance?: number;
  direction?: 'vertical' | 'horizontal';
  reverse?: boolean;
  duration?: number;
  delay?: number;
  initialOpacity?: number;
  animateOpacity?: boolean;
  scale?: number;
  className?: string;
}

/**
 * Adapted from React Bits AnimatedContent (TS + Motion + Tailwind).
 * Smoothly translates and scales sections/cards into view while
 * honoring prefers-reduced-motion.
 */
export function AnimatedContent({
  children,
  distance = 24,
  direction = 'vertical',
  reverse = false,
  duration = 0.45,
  delay = 0,
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  className = '',
}: AnimatedContentProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const offset = reverse ? -distance : distance;
  const initialTransform =
    direction === 'horizontal' ? { x: offset, y: 0 } : { x: 0, y: offset };

  return (
    <motion.div
      initial={{
        ...initialTransform,
        scale,
        opacity: animateOpacity ? initialOpacity : 1,
      }}
      animate={{
        x: 0,
        y: 0,
        scale: 1,
        opacity: 1,
      }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
