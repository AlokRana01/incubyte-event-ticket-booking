import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

interface CountUpProps {
  to: number;
  from?: number;
  durationMs?: number;
  className?: string;
}

/**
 * Adapted from React Bits CountUp.
 * Smoothly animates numeric KPI values while skipping motion when prefers-reduced-motion is set.
 */
export function CountUp({
  to,
  from = 0,
  durationMs = 450,
  className = '',
}: CountUpProps) {
  const prefersReducedMotion = useReducedMotion();
  const [value, setValue] = useState<number>(prefersReducedMotion ? to : from);

  useEffect(() => {
    if (prefersReducedMotion || durationMs <= 0) {
      setValue(to);
      return;
    }

    let frameId = 0;
    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) {
        startTime = now;
      }
      const progress = Math.max(0, Math.min((now - startTime) / durationMs, 1));
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [to, from, durationMs, prefersReducedMotion]);

  return <span className={`tabular-nums ${className}`}>{value}</span>;
}
