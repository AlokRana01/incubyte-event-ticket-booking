import { motion, useReducedMotion } from 'motion/react';

interface BlurTextProps {
  text: string;
  className?: string;
  delayMs?: number;
  as?: 'h1' | 'h2' | 'p' | 'span';
}

/**
 * Adapted from React Bits BlurText (TS + Tailwind).
 * Renders immediately without motion blur when prefers-reduced-motion is enabled.
 */
export function BlurText({
  text,
  className = '',
  delayMs = 35,
  as: Tag = 'h1',
}: BlurTextProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <Tag className={className}>{text}</Tag>;
  }

  const words = text.split(' ');

  return (
    <Tag className={`flex flex-wrap ${className}`} aria-label={text}>
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          aria-hidden="true"
          initial={{ filter: 'blur(6px)', opacity: 0, y: -6 }}
          animate={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
          transition={{
            duration: 0.3,
            delay: (index * delayMs) / 1000,
          }}
          className="inline-block"
        >
          {word}
          {index < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </Tag>
  );
}
