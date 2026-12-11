import { useReducedMotion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react';

interface SparkParticle {
  x: number;
  y: number;
  angle: number;
  startTime: number;
  color: string;
}

interface ClickSparkProps {
  children: ReactNode;
  sparkColor?: string | string[];
  sparkSize?: number;
  sparkRadius?: number;
  sparkCount?: number;
  duration?: number;
  easing?: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
  extraScale?: number;
  fullscreen?: boolean;
  className?: string;
}

/**
 * Adapted from React Bits ClickSpark (TS + Canvas + Tailwind).
 * Emits crisp radial spark bursts on pointer click while respecting
 * prefers-reduced-motion and remaining non-blocking to all UI controls.
 */
export function ClickSpark({
  children,
  sparkColor = '#4F46E5',
  sparkSize = 10,
  sparkRadius = 18,
  sparkCount = 8,
  duration = 420,
  easing = 'ease-out',
  extraScale = 1.0,
  fullscreen = false,
  className = '',
}: ClickSparkProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sparksRef = useRef<SparkParticle[]>([]);

  const applyEase = useCallback(
    (progress: number): number => {
      switch (easing) {
        case 'linear':
          return progress;
        case 'ease-in':
          return progress * progress;
        case 'ease-in-out':
          return progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        case 'ease-out':
        default:
          return progress * (2 - progress);
      }
    },
    [easing],
  );

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const syncCanvasSize = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = fullscreen
        ? window.innerWidth
        : containerRef.current?.clientWidth ?? 0;
      const height = fullscreen
        ? window.innerHeight
        : containerRef.current?.clientHeight ?? 0;

      if (width <= 0 || height <= 0) return;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    syncCanvasSize();

    if (fullscreen) {
      window.addEventListener('resize', syncCanvasSize);
      return () => window.removeEventListener('resize', syncCanvasSize);
    }

    if (typeof ResizeObserver === 'undefined' || !containerRef.current) {
      return;
    }

    const observer = new ResizeObserver(syncCanvasSize);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [fullscreen, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;

    const draw = (timestamp: number) => {
      const dpr = window.devicePixelRatio || 1;
      const logicalWidth = canvas.width / dpr;
      const logicalHeight = canvas.height / dpr;
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      sparksRef.current = sparksRef.current.filter((spark) => {
        const elapsed = timestamp - spark.startTime;
        if (elapsed >= duration) {
          return false;
        }

        const progress = elapsed / duration;
        const eased = applyEase(progress);
        const distance = eased * sparkRadius * extraScale;
        const lineLength = sparkSize * (1 - eased);

        const x1 = spark.x + distance * Math.cos(spark.angle);
        const y1 = spark.y + distance * Math.sin(spark.angle);
        const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle);
        const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle);

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - eased);
        ctx.strokeStyle = spark.color;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();

        return true;
      });

      animationId = requestAnimationFrame(draw);
    };

    animationId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animationId);
  }, [applyEase, duration, extraScale, prefersReducedMotion, sparkRadius, sparkSize]);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let x = event.clientX;
    let y = event.clientY;
    if (!fullscreen) {
      const rect = canvas.getBoundingClientRect();
      x = event.clientX - rect.left;
      y = event.clientY - rect.top;
    }

    const palette = Array.isArray(sparkColor) ? sparkColor : [sparkColor];
    const now = performance.now();
    const newSparks: SparkParticle[] = Array.from(
      { length: sparkCount },
      (_, index) => ({
        x,
        y,
        angle: (2 * Math.PI * index) / sparkCount,
        startTime: now,
        color: palette[index % palette.length] || '#4F46E5',
      }),
    );

    sparksRef.current.push(...newSparks);
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className={`relative w-full ${className}`}
    >
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={
            fullscreen
              ? 'pointer-events-none fixed inset-0 z-[60]'
              : 'pointer-events-none absolute inset-0 z-10'
          }
        />
      )}
      {children}
    </div>
  );
}
