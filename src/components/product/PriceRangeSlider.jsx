import { useEffect, useState } from 'react';
import { formatPrice } from '../../utils/format';

const stepFor = (min, max) => (max - min > 100000 ? 1000 : max - min > 10000 ? 500 : 50);

// Dual-handle slider plus number inputs. `value` is { min, max } (null = no limit).
export const PriceRangeSlider = ({ bounds, value, onCommit }) => {
  const lo = bounds.min;
  const hi = Math.max(bounds.max, bounds.min + 1);
  const [range, setRange] = useState([value.min ?? lo, value.max ?? hi]);

  useEffect(() => {
    setRange([value.min ?? lo, value.max ?? hi]);
  }, [value.min, value.max, lo, hi]);

  const step = stepFor(lo, hi);
  const pct = (n) => ((n - lo) / (hi - lo)) * 100;

  const commit = (r = range) => {
    let [a, b] = r;
    a = Math.min(Math.max(Number(a) || lo, lo), hi);
    b = Math.min(Math.max(Number(b) || hi, lo), hi);
    if (a > b) [a, b] = [b, a];
    setRange([a, b]);
    onCommit({ min: a <= lo ? null : a, max: b >= hi ? null : b });
  };

  const moveMin = (n) => setRange(([, b]) => [Math.min(Number(n), b), b]);
  const moveMax = (n) => setRange(([a]) => [a, Math.max(Number(n), a)]);

  return (
    <div>
      <div className="relative mx-2 mb-4 mt-3 h-5">
        <div className="absolute top-2 h-1 w-full rounded bg-gray-200" />
        <div className="absolute top-2 h-1 rounded bg-brand" style={{ left: `${pct(range[0])}%`, width: `${pct(range[1]) - pct(range[0])}%` }} />
        <input type="range" aria-label="Minimum price" min={lo} max={hi} step={step} value={range[0]} onChange={(e) => moveMin(e.target.value)} onMouseUp={() => commit()} onTouchEnd={() => commit()} onKeyUp={() => commit()} className="range-thumb absolute left-0 top-0 h-5 w-full" />
        <input type="range" aria-label="Maximum price" min={lo} max={hi} step={step} value={range[1]} onChange={(e) => moveMax(e.target.value)} onMouseUp={() => commit()} onTouchEnd={() => commit()} onKeyUp={() => commit()} className="range-thumb absolute left-0 top-0 h-5 w-full" />
      </div>
      <div className="flex items-center gap-2">
        <input type="number" aria-label="Minimum price value" className="input !px-2 !py-1.5" value={range[0]} min={lo} max={hi} onChange={(e) => setRange([e.target.value, range[1]])} onBlur={() => commit()} onKeyDown={(e) => e.key === 'Enter' && commit()} />
        <span className="text-gray-400">to</span>
        <input type="number" aria-label="Maximum price value" className="input !px-2 !py-1.5" value={range[1]} min={lo} max={hi} onChange={(e) => setRange([range[0], e.target.value])} onBlur={() => commit()} onKeyDown={(e) => e.key === 'Enter' && commit()} />
      </div>
      <p className="mt-1.5 text-xs text-gray-500">{formatPrice(lo)} - {formatPrice(hi)}</p>
    </div>
  );
};
