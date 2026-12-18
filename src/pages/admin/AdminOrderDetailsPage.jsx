import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PackageSearch } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { OrderTracker } from '../../components/account/OrderTracker';
import { AddressText } from '../../components/account/AddressForm';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProductImage } from '../../components/common/ProductImage';
import { EmptyState } from '../../components/common/EmptyState';
import { PageLoader } from '../../components/common/Spinner';
import { Button } from '../../components/common/Button';
import { ORDER_STATUSES } from '../../config/siteConfig';
import { formatDateTime, formatPrice } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const AdminOrderDetailsPage = () => {
  const { id } = useParams();
  const { data: order, loading, setData } = useAsync(() => orderService.getById(id), [id]);
  const [next, setNext] = useState('');
  const [saving, setSaving] = useState(false);
  useDocumentTitle(order ? `Order ${order.id} | Admin` : 'Order | Admin');
  useEffect(() => { if (order) setNext(order.status); }, [order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <PageLoader />;
  if (!order) return <EmptyState icon={PackageSearch} title="Order not found" actionLabel="Back to orders" actionTo="/admin/orders" />;

  const locked = ['Delivered', 'Cancelled'].includes(order.status);
  const update = async () => {
    setSaving(true);
    try {
      setData(await orderService.updateStatus(order.id, next));
      toast.success(`Order status changed to ${next}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title={`Order ${order.id}`} subtitle={`Placed ${formatDateTime(order.createdAt)}`} actions={<Link to="/admin/orders" className="btn-outline">Back to orders</Link>} />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <section className="card p-4 sm:p-6">
            <h2 className="mb-2 text-lg font-extrabold">Ordered products</h2>
            <ul className="divide-y">
              {order.items.map((i) => (
                <li key={i.variantId} className="flex gap-3 py-3">
                  <ProductImage src={i.image} alt="" className="h-16 w-16 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1 text-sm"><p className="font-medium">{i.brand} {i.name}</p><p className="text-xs text-gray-600">{[i.color, i.size].filter(Boolean).join(' · ')} · Qty {i.qty} × {formatPrice(i.price)}</p></div>
                  <p className="text-sm font-bold">{formatPrice(i.qty * i.price)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 ml-auto max-w-xs space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.pricing.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd>{order.pricing.delivery ? formatPrice(order.pricing.delivery) : 'FREE'}</dd></div>
              <div className="flex justify-between text-base font-extrabold"><dt>Total</dt><dd>{formatPrice(order.pricing.total)}</dd></div>
            </dl>
          </section>
          <section className="card p-4 sm:p-6"><h2 className="mb-4 text-lg font-extrabold">Order history</h2><OrderTracker order={order} /></section>
        </div>
        <div className="space-y-4">
          <section className="card p-4">
            <h2 className="mb-2 font-extrabold">Update status</h2>
            <p className="mb-2 flex items-center gap-2 text-sm">Current: <StatusBadge status={order.status} /></p>
            <select value={next} onChange={(e) => setNext(e.target.value)} disabled={locked} aria-label="New order status" className="input">{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            <Button className="mt-3 w-full" onClick={update} disabled={locked || next === order.status} loading={saving}>Update status</Button>
            {locked && <p className="mt-2 text-xs text-gray-500">{order.status} orders cannot be changed.</p>}
          </section>
          <section className="card p-4 text-sm">
            <h2 className="mb-2 font-extrabold">Customer</h2>
            <p className="font-medium">{order.customer.name}</p><p className="text-gray-600">{order.customer.email}</p><p className="text-gray-600">{order.customer.phone}</p>
            {order.userId && <Link to={`/admin/customers/${order.userId}`} className="link mt-2 inline-block text-xs">View customer profile</Link>}
          </section>
          <section className="card p-4"><h2 className="mb-2 font-extrabold">Shipping address</h2><AddressText a={order.shippingAddress} /></section>
          <section className="card p-4 text-sm"><h2 className="mb-2 font-extrabold">Payment</h2><p>{order.paymentMethod}</p><p className="mt-1"><StatusBadge status={order.paymentStatus} /></p></section>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetailsPage;
