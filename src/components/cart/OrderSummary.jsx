import { Truck } from 'lucide-react';
import { formatPrice } from '../../utils/format';

export const OrderSummary = ({ totals, rules, children, title = 'Order summary' }) => (
  <div className="card p-4 sm:p-5">
    <h2 className="mb-3 text-lg font-extrabold">{title}</h2>
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt>Items ({totals.itemCount})</dt><dd>{formatPrice(totals.mrpTotal)}</dd></div>
      <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>- {formatPrice(totals.discount)}</dd></div>
      <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(totals.subtotal)}</dd></div>
      <div className="flex justify-between"><dt>Delivery charges</dt><dd>{totals.delivery === 0 ? <span className="font-semibold text-green-700">FREE</span> : formatPrice(totals.delivery)}</dd></div>
      <div className="flex justify-between border-t pt-3 text-base font-extrabold"><dt>Order total</dt><dd data-testid="order-total">{formatPrice(totals.total)}</dd></div>
    </dl>
    {totals.discount > 0 && <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-800">You save {formatPrice(totals.discount)} on this order</p>}
    {totals.itemCount > 0 && totals.delivery > 0 && (
      <p className="mt-2 flex items-start gap-2 text-xs text-gray-600"><Truck size={14} className="mt-0.5 shrink-0" /> Add {formatPrice(rules.freeDeliveryAbove - totals.subtotal)} more for free delivery.</p>
    )}
    {children && <div className="mt-4 space-y-2">{children}</div>}
  </div>
);
