interface LoadingSkeletonProps {
  lines?: number;
  variant?: 'default' | 'eventCard';
  className?: string;
}

export function LoadingSkeleton({
  lines = 3,
  variant = 'default',
  className = '',
}: LoadingSkeletonProps) {
  if (variant === 'eventCard') {
    return (
      <div
        role="status"
        aria-label="Loading content"
        className={`animate-pulse overflow-hidden rounded-2xl border border-[#271e37] bg-[#0d071b] shadow-lg shadow-black/30 ${className}`}
      >
        <div className="h-24 bg-[#140c28] px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="h-5 w-20 rounded-full bg-[#241842]" />
            <div className="h-5 w-16 rounded-full bg-[#241842]" />
          </div>
        </div>
        <div className="space-y-4 p-6">
          <div className="space-y-2">
            <div className="h-5 w-3/4 rounded bg-[#241842]" />
            <div className="h-3 w-1/3 rounded bg-[#241842]" />
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-2/3 rounded bg-[#241842]" />
            <div className="h-3.5 w-1/2 rounded bg-[#241842]" />
          </div>
          <div className="h-2 w-full rounded-full bg-[#170f2e]" />
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <div className="h-9 rounded-lg bg-[#241842]" />
            <div className="h-9 rounded-lg bg-[#241842]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Loading content"
      className={`animate-pulse space-y-3 rounded-2xl border border-[#271e37] bg-[#0d071b] p-5 ${className}`}
    >
      <div className="h-4 w-1/3 rounded bg-[#241842]" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded bg-[#241842] ${
            idx === lines - 1 ? 'w-2/3' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}
