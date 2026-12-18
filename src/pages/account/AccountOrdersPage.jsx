import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { ORDER_STATUSES } from '../../config/siteConfig';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProductImage } from '../../components/common/ProductImage';
import { Skeleton } from '../../components/common/Skeleton';
import { formatDate, formatPrice } from '../../utils/format';

const AccountOrdersPage = () => {
  useDocumentTitle('My orders');
  const user = useAuthStore((s) => s.user);
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useAsync(() => orderService.getMyOrders(user.id), [user.id]);
  const orders = (data || []).filter((o) => !status || o.status === status);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">My orders</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter orders by status" className="input !w-auto">
          <option value="">All orders</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
      ) : orders.length === 0 ? (
        <EmptyState icon={Package} title={status ? `No ${status.toLowerCase()} orders` : 'No orders yet'} message="When you place an order it will show up here." actionLabel="Start shopping" actionTo="/" />
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-gray-50 px-4 py-3 text-sm">
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  <span><span className="block text-xs text-gray-500">Order placed</span>{formatDate(o.createdAt)}</span>
                  <span><span className="block text-xs text-gray-500">Total</span>{formatPrice(o.pricing.total)}</span>
                  <span><span className="block text-xs text-gray-500">Order ID</span>{o.id}</span>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex gap-2">
                  {o.items.slice(0, 4).map((i) => <ProductImage key={i.variantId} src={i.image} alt={i.name} className="h-16 w-16 rounded-lg object-cover" />)}
                  {o.items.length > 4 && <span className="flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100 text-sm font-semibold">+{o.items.length - 4}</span>}
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-gray-700">{o.items.map((i) => i.name).join(', ')}</p>
                <Link to={`/account/orders/${o.id}`} className="btn-outline">View details &amp; track</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AccountOrdersPage;
