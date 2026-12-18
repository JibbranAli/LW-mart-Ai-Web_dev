import { Minus, Plus } from 'lucide-react';

export const QuantityInput = ({ value, max, min = 1, onChange, size = 'md' }) => (
  <div className={`inline-flex items-center rounded-lg border border-gray-300 bg-white ${size === 'sm' ? 'text-sm' : ''}`}>
    <button type="button" className="px-2.5 py-1.5 hover:bg-gray-100 disabled:opacity-40" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
      <Minus size={14} />
    </button>
    <span className="min-w-8 text-center font-semibold" aria-live="polite">{value}</span>
    <button type="button" className="px-2.5 py-1.5 hover:bg-gray-100 disabled:opacity-40" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity">
      <Plus size={14} />
    </button>
  </div>
);
