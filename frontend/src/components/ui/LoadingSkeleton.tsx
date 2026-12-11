interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

export function LoadingSkeleton({
  lines = 3,
  className = '',
}: LoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className={`animate-pulse space-y-3 rounded-xl border border-slate-200 bg-white p-5 ${className}`}
    >
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded bg-slate-200 ${
            idx === lines - 1 ? 'w-2/3' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}
