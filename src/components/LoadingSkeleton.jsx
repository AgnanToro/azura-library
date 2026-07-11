export function StatSkeleton() {
  return (
    <div className="card p-6">
      <div className="skeleton h-10 w-10" />
      <div className="mt-6 skeleton h-8 w-20" />
      <div className="mt-3 skeleton h-4 w-36" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 4 }) {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-slate-200 dark:border-white/10 p-5">
        <div className="skeleton h-5 w-48" />
      </div>
      <div className="divide-y divide-slate-200 dark:divide-white/10">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} className="grid gap-4 p-5 md:grid-cols-4">
            {Array.from({ length: columns }).map((__, columnIndex) => (
              <div key={columnIndex} className="skeleton h-5 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="card p-5 flex flex-col gap-4">
      {/* Icon / cover placeholder */}
      <div className="skeleton h-32 w-full rounded-xl" />
      {/* Badge */}
      <div className="skeleton h-5 w-20 rounded-full" />
      {/* Title */}
      <div className="skeleton h-5 w-full" />
      <div className="skeleton h-5 w-3/4" />
      {/* Meta lines */}
      <div className="skeleton h-4 w-1/2" />
      <div className="skeleton h-4 w-2/5" />
    </div>
  );
}

export function CardSkeletonGrid({ count = 4 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
