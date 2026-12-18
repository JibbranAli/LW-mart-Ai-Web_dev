import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from '../common/Skeleton';

// A titled, horizontally scrollable row of products.
export const ProductSection = ({ title, subtitle, products, loading, viewAllTo, id }) => {
  const scroller = useRef(null);
  const scroll = (dir) => scroller.current?.scrollBy({ left: dir * 520, behavior: 'smooth' });

  if (!loading && (!products || products.length === 0)) return null;
  return (
    <section id={id} className="card p-4 sm:p-5" aria-label={title}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold sm:text-xl">{title}</h2>
          {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {viewAllTo && <Link to={viewAllTo} className="link text-sm font-medium">See all</Link>}
          <button onClick={() => scroll(-1)} className="hidden rounded-full border bg-white p-1.5 shadow-sm hover:bg-gray-50 md:block" aria-label={`Scroll ${title} left`}>
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => scroll(1)} className="hidden rounded-full border bg-white p-1.5 shadow-sm hover:bg-gray-50 md:block" aria-label={`Scroll ${title} right`}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div ref={scroller} className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
        {loading
          ? Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="w-44 shrink-0 sm:w-52"><ProductCardSkeleton /></div>
            ))
          : products.map((p) => <ProductCard key={p.id} product={p} compact />)}
      </div>
    </section>
  );
};
