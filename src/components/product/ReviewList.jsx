import { BadgeCheck } from 'lucide-react';
import { Rating } from '../common/Rating';
import { formatDate } from '../../utils/format';

export const ReviewList = ({ product, reviews }) => {
  const counts = [5, 4, 3, 2, 1].map((n) => reviews.filter((r) => r.rating === n).length);
  const max = Math.max(1, ...counts);
  return (
    <div className="grid gap-6 md:grid-cols-[260px_1fr]">
      <div>
        <p className="text-4xl font-extrabold">{product.rating.toFixed(1)}<span className="text-lg text-gray-500"> / 5</span></p>
        <Rating value={product.rating} showValue={false} size={18} />
        <p className="mt-1 text-sm text-gray-600">{product.reviewCount.toLocaleString('en-IN')} ratings</p>
        <div className="mt-3 space-y-1.5">
          {[5, 4, 3, 2, 1].map((n, i) => (
            <div key={n} className="flex items-center gap-2 text-xs">
              <span className="w-6">{n}★</span>
              <div className="h-2 flex-1 overflow-hidden rounded bg-gray-200">
                <div className="h-full bg-brand" style={{ width: `${(counts[i] / max) * 100}%` }} />
              </div>
              <span className="w-4 text-right text-gray-500">{counts[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <ul className="divide-y">
        {reviews.map((r) => (
          <li key={r.id} className="py-4 first:pt-0">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">{r.author[0]}</span>
              <span className="text-sm font-semibold">{r.author}</span>
              {r.verified && <span className="inline-flex items-center gap-1 text-xs text-green-700"><BadgeCheck size={14} /> Verified purchase</span>}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Rating value={r.rating} showValue={false} />
              <span className="text-sm font-bold">{r.title}</span>
            </div>
            <p className="text-xs text-gray-500">Reviewed on {formatDate(r.date)}</p>
            <p className="mt-1.5 text-sm text-gray-800">{r.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};
