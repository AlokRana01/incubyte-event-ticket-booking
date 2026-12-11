import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

interface AnimatedListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
}

/**
 * Adapted from React Bits AnimatedList (TS + Tailwind).
 * Provides restrained staggered item entrance with prefers-reduced-motion support.
 */
export function AnimatedList<T>({
  items,
  getKey,
  renderItem,
  className = '',
}: AnimatedListProps<T>) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={className}>
      {items.map((item, index) => {
        const key = getKey(item);
        if (prefersReducedMotion) {
          return <div key={key}>{renderItem(item, index)}</div>;
        }
        return (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.22,
              delay: Math.min(index * 0.04, 0.28),
            }}
          >
            {renderItem(item, index)}
          </motion.div>
        );
      })}
    </div>
  );
}
