import { Star } from 'lucide-react';

export const Rating = ({ value = 0, count, size = 14, showValue = true }) => {
  const full = Math.round(value * 2) / 2;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs" aria-label={`Rated ${value} out of 5`}>
      {showValue && (
        <span className="inline-flex items-center gap-0.5 rounded bg-green-700 px-1.5 py-0.5 font-semibold text-white">
          {value.toFixed(1)} <Star size={size - 3} className="fill-white" />
        </span>
      )}
      {!showValue && (
        <span className="inline-flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={size} className={n <= full ? 'fill-brand text-brand' : 'text-gray-300'} />
          ))}
        </span>
      )}
      {count !== undefined && <span className="text-gray-500">({count.toLocaleString('en-IN')})</span>}
    </span>
  );
};
