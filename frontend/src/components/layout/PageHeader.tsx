import type { ReactNode } from 'react';
import { BlurText } from '../reactbits/BlurText';
import { ShinyText } from '../reactbits/ShinyText';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-[#271e37] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider">
            <ShinyText>{eyebrow}</ShinyText>
          </p>
        )}
        <BlurText
          text={title}
          as="h1"
          className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
        />
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </div>
  );
}
