import type { ElementType, ReactNode } from 'react';

interface StarBorderProps {
  as?: ElementType;
  color?: string;
  speed?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Adapted from React Bits StarBorder (TS + Tailwind).
 * Provides an understated animated accent border using CSS keyframes.
 */
export function StarBorder({
  as: Component = 'div',
  color = '#a78bfa',
  speed = '6s',
  className = '',
  children,
}: StarBorderProps) {
  return (
    <Component
      className={`relative inline-flex overflow-hidden rounded-xl p-[1px] ${className}`}
    >
      <div
        aria-hidden="true"
        className="animate-star-bottom pointer-events-none absolute -bottom-2.5 right-[-250%] z-0 h-1/2 w-[300%] rounded-full opacity-60"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 15%)`,
          animationDuration: speed,
        }}
      />
      <div
        aria-hidden="true"
        className="animate-star-top pointer-events-none absolute -top-2.5 left-[-250%] z-0 h-1/2 w-[300%] rounded-full opacity-60"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 15%)`,
          animationDuration: speed,
        }}
      />
      <div className="relative z-10 w-full rounded-[11px] bg-[#0d071b]">{children}</div>
    </Component>
  );
}
