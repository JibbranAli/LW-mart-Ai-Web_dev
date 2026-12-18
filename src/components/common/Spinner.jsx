import { Loader2 } from 'lucide-react';

export const Spinner = ({ size = 18, className = '' }) => <Loader2 size={size} className={`animate-spin ${className}`} aria-label="Loading" />;

export const PageLoader = () => (
  <div className="flex min-h-[50vh] items-center justify-center text-brand">
    <Loader2 size={36} className="animate-spin" aria-label="Loading" />
  </div>
);
