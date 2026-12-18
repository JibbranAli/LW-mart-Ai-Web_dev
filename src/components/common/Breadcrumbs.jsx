import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

// items: [{ label, to? }] - the last item is the current page.
export const Breadcrumbs = ({ items }) => (
  <nav aria-label="Breadcrumb" className="mb-3 overflow-x-auto no-scrollbar">
    <ol className="flex items-center gap-1 whitespace-nowrap text-xs text-gray-600 sm:text-sm">
      {items.map((item, i) => (
        <li key={`${item.label}${i}`} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={14} className="text-gray-400" />}
          {item.to && i < items.length - 1 ? (
            <Link to={item.to} className="hover:text-brand-dark hover:underline">{item.label}</Link>
          ) : (
            <span className="font-medium text-ink" aria-current="page">{item.label}</span>
          )}
        </li>
      ))}
    </ol>
  </nav>
);
