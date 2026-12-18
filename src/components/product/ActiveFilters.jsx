import { X } from 'lucide-react';
import { formatPrice } from '../../utils/format';

// Chips for every applied filter. Each chip removes just that filter.
export const ActiveFilters = ({ filters, options, onChange, onClear }) => {
  const chips = [];
  if (filters.minPrice != null || filters.maxPrice != null) {
    const label = `${filters.minPrice != null ? formatPrice(filters.minPrice) : 'Any'} - ${filters.maxPrice != null ? formatPrice(filters.maxPrice) : 'Any'}`;
    chips.push({ key: 'price', label, remove: () => onChange({ ...filters, minPrice: null, maxPrice: null }) });
  }
  filters.brand.forEach((b) => chips.push({ key: `brand-${b}`, label: b, remove: () => onChange({ ...filters, brand: filters.brand.filter((x) => x !== b) }) }));
  if (filters.rating) chips.push({ key: 'rating', label: `${filters.rating}★ & above`, remove: () => onChange({ ...filters, rating: null }) });
  if (filters.discount) chips.push({ key: 'discount', label: `${filters.discount}% off or more`, remove: () => onChange({ ...filters, discount: null }) });
  if (filters.stock) chips.push({ key: 'stock', label: filters.stock === 'in' ? 'In stock' : 'Out of stock', remove: () => onChange({ ...filters, stock: '' }) });
  Object.entries(filters.attrs).forEach(([key, values]) => {
    const label = options?.filters.find((f) => f.key === key)?.label || key;
    values.forEach((v) =>
      chips.push({ key: `${key}-${v}`, label: `${label}: ${v}`, remove: () => onChange({ ...filters, attrs: { ...filters.attrs, [key]: values.filter((x) => x !== v) } }) }),
    );
  });

  if (!chips.length) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2" aria-label="Applied filters">
      {chips.map((c) => (
        <span key={c.key} className="inline-flex items-center gap-1 rounded-full border border-brand bg-brand-soft py-1 pl-3 pr-1.5 text-xs font-medium text-navy-900">
          {c.label}
          <button onClick={c.remove} aria-label={`Remove filter ${c.label}`} className="rounded-full p-0.5 hover:bg-brand-light">
            <X size={13} />
          </button>
        </span>
      ))}
      <button onClick={onClear} className="text-xs font-semibold text-sky-700 hover:underline">Clear all</button>
    </div>
  );
};
