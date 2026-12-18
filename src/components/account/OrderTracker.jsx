import { Check, X } from 'lucide-react';
import { TRACKING_STEPS } from '../../config/siteConfig';
import { formatDateTime } from '../../utils/format';

// Horizontal progress (desktop) + history list. Works for customer and admin views.
export const OrderTracker = ({ order }) => {
  const cancelled = order.status === 'Cancelled';
  const reached = (s) => order.timeline.find((t) => t.status === s);
  const currentIndex = TRACKING_STEPS.indexOf(order.status);

  return (
    <div>
      {cancelled ? (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"><X size={16} /> This order was cancelled.</p>
      ) : (
        <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
          {TRACKING_STEPS.map((s, i) => {
            const done = i <= currentIndex;
            return (
              <li key={s} className="flex flex-col items-center text-center">
                <div className="flex w-full items-center">
                  <span className={`h-1 flex-1 ${i === 0 ? 'invisible' : i <= currentIndex ? 'bg-green-600' : 'bg-gray-200'}`} />
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-500'}`}>{done ? <Check size={14} /> : i + 1}</span>
                  <span className={`h-1 flex-1 ${i === TRACKING_STEPS.length - 1 ? 'invisible' : i < currentIndex ? 'bg-green-600' : 'bg-gray-200'}`} />
                </div>
                <span className={`mt-1 text-[11px] font-semibold sm:text-xs ${done ? 'text-ink' : 'text-gray-400'}`}>{s}</span>
                {reached(s) && <span className="hidden text-[10px] text-gray-500 sm:block">{new Date(reached(s).date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
              </li>
            );
          })}
        </ol>
      )}
      <ul className="mt-4 space-y-3 border-l-2 border-gray-200 pl-4">
        {[...order.timeline].reverse().map((t, i) => (
          <li key={t.status + t.date} className="relative">
            <span className={`absolute -left-[22px] top-1 h-3 w-3 rounded-full ${i === 0 ? (t.status === 'Cancelled' ? 'bg-red-500' : 'bg-green-600') : 'bg-gray-300'}`} />
            <p className="text-sm font-semibold">{t.status}</p>
            <p className="text-xs text-gray-600">{t.note}</p>
            <p className="text-xs text-gray-400">{formatDateTime(t.date)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};
