export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-md bg-gray-200 ${className}`} />;

export const ProductCardSkeleton = () => (
  <div className="card overflow-hidden p-3">
    <Skeleton className="aspect-[4/5] w-full" />
    <Skeleton className="mt-3 h-3 w-1/3" />
    <Skeleton className="mt-2 h-4 w-full" />
    <Skeleton className="mt-2 h-4 w-2/3" />
    <Skeleton className="mt-3 h-5 w-1/2" />
  </div>
);

export const ProductGridSkeleton = ({ count = 8, className = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4' }) => (
  <div className={className}>
    {Array.from({ length: count }, (_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 6 }) => (
  <div className="space-y-3 p-4">
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} className="h-10 w-full" />
    ))}
  </div>
);
