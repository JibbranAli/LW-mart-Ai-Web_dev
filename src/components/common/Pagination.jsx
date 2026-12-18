import { ChevronLeft, ChevronRight } from 'lucide-react';

const pageList = (page, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, page, page - 1, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ['...', p] : [p]));
};

export const Pagination = ({ page, totalPages, onChange }) => {
  if (totalPages <= 1) return null;
  const go = (p) => {
    onChange(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <nav className="mt-8 flex items-center justify-center gap-1" aria-label="Pagination">
      <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => go(page - 1)} aria-label="Previous page">
        <ChevronLeft size={16} /> <span className="hidden sm:inline">Prev</span>
      </button>
      {pageList(page, totalPages).map((p, i) =>
        p === '...' ? (
          <span key={`gap${i}`} className="px-2 text-gray-400">...</span>
        ) : (
          <button
            key={p}
            onClick={() => go(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${p === page ? 'bg-navy-800 text-white' : 'border border-gray-300 bg-white hover:bg-gray-50'}`}
          >
            {p}
          </button>
        ),
      )}
      <button className="btn-outline btn-sm" disabled={page >= totalPages} onClick={() => go(page + 1)} aria-label="Next page">
        <span className="hidden sm:inline">Next</span> <ChevronRight size={16} />
      </button>
    </nav>
  );
};
