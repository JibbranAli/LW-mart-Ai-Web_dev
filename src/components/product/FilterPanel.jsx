import { useState } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Checkbox } from '../common/Checkbox';
import { PriceRangeSlider } from './PriceRangeSlider';
import { DISCOUNT_OPTIONS, RATING_OPTIONS } from '../../config/filterConfig';
import { emptyFilters } from '../../utils/filterParams';

const Section = ({ title, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-gray-200 py-3">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between text-left text-sm font-bold text-ink">
        {title}
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  );
};

const toggleIn = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

const OptionList = ({ options, selected, onToggle, limit = 6 }) => {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? options : options.slice(0, limit);
  return (
    <div>
      {shown.map((o) => (
        <Checkbox key={o.value} label={o.value} count={o.count} checked={selected.includes(o.value)} onChange={() => onToggle(o.value)} />
      ))}
      {options.length > limit && (
        <button className="mt-1 text-xs font-semibold text-sky-700 hover:underline" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show less' : `Show ${options.length - limit} more`}
        </button>
      )}
    </div>
  );
};

/**
 * Filter sidebar content (used in the desktop sidebar and the mobile drawer).
 * options: result of productService.getFilterOptions
 * categoryLinks: [{ label, to, active, depth }]
 */
export const FilterPanel = ({ options, filters, onChange, onClear, categoryLinks = [] }) => {
  if (!options) return null;
  const set = (patch) => onChange({ ...filters, ...patch });
  const setAttr = (key, values) => onChange({ ...filters, attrs: { ...filters.attrs, [key]: values } });

  return (
    <div>
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <h2 className="text-base font-extrabold">Filters</h2>
        <button className="text-xs font-semibold text-sky-700 hover:underline" onClick={onClear}>Clear all</button>
      </div>

      {categoryLinks.length > 0 && (
        <Section title="Category">
          <ul className="space-y-1">
            {categoryLinks.map((c) => (
              <li key={c.label} style={{ paddingLeft: c.depth * 14 }}>
                <Link to={c.to} className={`block rounded px-2 py-1 text-sm ${c.active ? 'bg-brand-soft font-bold text-brand-dark' : 'text-gray-700 hover:bg-gray-100'}`}>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {options.price.max > options.price.min && (
        <Section title="Price">
          <PriceRangeSlider bounds={options.price} value={{ min: filters.minPrice, max: filters.maxPrice }} onCommit={({ min, max }) => set({ minPrice: min, maxPrice: max })} />
        </Section>
      )}

      {options.brands.length > 0 && (
        <Section title="Brand">
          <OptionList options={options.brands} selected={filters.brand} onToggle={(v) => set({ brand: toggleIn(filters.brand, v) })} />
        </Section>
      )}

      {options.filters.map((f) => (
        <Section key={f.key} title={f.label} defaultOpen={false}>
          <OptionList options={options.attrs[f.key] || []} selected={filters.attrs[f.key] || []} onToggle={(v) => setAttr(f.key, toggleIn(filters.attrs[f.key] || [], v))} />
        </Section>
      ))}

      <Section title="Customer Ratings">
        {RATING_OPTIONS.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
            <input type="radio" name="rating-filter" className="accent-brand" checked={filters.rating === r} onChange={() => set({ rating: r })} />
            <span className="flex items-center">
              {r} <Star size={13} className="mx-0.5 fill-brand text-brand" /> & above
            </span>
          </label>
        ))}
      </Section>

      <Section title="Discount">
        {DISCOUNT_OPTIONS.map((d) => (
          <label key={d} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
            <input type="radio" name="discount-filter" className="accent-brand" checked={filters.discount === d} onChange={() => set({ discount: d })} />
            {d}% or more
          </label>
        ))}
      </Section>

      <Section title="Availability">
        {[['', 'All products'], ['in', 'In stock'], ['out', 'Out of stock']].map(([value, label]) => (
          <label key={label} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
            <input type="radio" name="stock-filter" className="accent-brand" checked={filters.stock === value} onChange={() => set({ stock: value })} />
            {label}
          </label>
        ))}
      </Section>
    </div>
  );
};

export { emptyFilters };
