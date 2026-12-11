import { useEffect, useState } from 'react';
import {
  getCategoryVisualTheme,
  resolveEventImageUrl,
} from '../../utils/categoryTheme';

interface EventPosterProps {
  name: string;
  category: string;
  imageUrl?: string | null;
  className?: string;
}

/**
 * Displays the uploaded event poster image with a clean category-themed visual fallback
 * whenever no image is attached or loading fails.
 */
export function EventPoster({
  name,
  category,
  imageUrl,
  className = 'h-44 w-full',
}: EventPosterProps) {
  const resolved = resolveEventImageUrl(imageUrl);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolved]);

  const theme = getCategoryVisualTheme(category);
  const CategoryIcon = theme.icon;

  if (resolved && !hasError) {
    return (
      <div className={`relative overflow-hidden bg-[#120a24] ${className}`}>
        <img
          src={resolved}
          alt={name}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${theme.bannerGradient} ${className}`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${theme.accentBar}`}
      />
      <div className="flex flex-col items-center gap-2 px-4 text-center">
        <span
          aria-hidden="true"
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${theme.iconBg}`}
        >
          <CategoryIcon className="h-5 w-5" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          {category}
        </span>
      </div>
    </div>
  );
}
