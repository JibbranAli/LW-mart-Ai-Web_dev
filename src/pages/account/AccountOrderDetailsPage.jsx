import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PackageSearch } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useCartStore } from '../../stores/useCartStore';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { OrderTracker } from '../../components/account/OrderTracker';
import { AddressText } from '../../components/account/AddressForm';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProductImage } from '../../components/common/ProductImage';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { PageLoader } from '../../components/common/Spinner';
import { formatDateTime, formatPrice } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const AccountOrderDetailsPage = () => {
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const addItem = useCartStore((s) => s.addItem);
  const { data: order, loading, setData } = useAsync(() => orderService.getById(id, user.id), [id, user.id]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(order ? `Order ${order.id}` : 'Order');

  if (loading) return <PageLoader />;
  if (!order) return <EmptyState icon={PackageSearch} title="Order not found" message="This order does not exist in your account." actionLabel="Back to my orders" actionTo="/account/orders" />;

  const cancellable = ['Pending', 'Confirmed'].includes(order.status);

  const cancel = async () => {
    setBusy(true);
    try {
      setData(await orderService.cancel(order.id, user.id));
      toast.success('Order cancelled');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  const buyAgain = async () => {
    setBusy(true);
    let added = 0;
    for (const line of order.items) {
      const product = await productService.getById(line.productId);
      if (product?.active && (await addItem(product, line.variantId, line.qty))) added += 1;
    }
    setBusy(false);
    if (added) toast.success(`${added} item(s) added to your cart`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/account/orders" className="link text-sm">&larr; All orders</Link>
          <h1 className="text-2xl font-extrabold">Order {order.id}</h1>
          <p className="text-sm text-gray-600">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <Button variant="outline" size="sm" onClick={buyAgain} loading={busy}>Buy again</Button>
          {cancellable && <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>Cancel order</Button>}
        </div>
      </div>

      <section className="card p-4 sm:p-6"><h2 className="mb-4 text-lg font-extrabold">Order tracking</h2><OrderTracker order={order} /></section>

      <section className="card p-4 sm:p-6">
        <h2 className="mb-2 text-lg font-extrabold">Items</h2>
        <ul className="divide-y">
          {order.items.map((i) => (
            <li key={i.variantId} className="flex gap-3 py-3">
              <ProductImage src={i.image} alt={i.name} className="h-20 w-20 rounded-lg object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <Link to={`/product/${i.slug}`} className="line-clamp-2 font-medium hover:text-brand-dark">{i.name}</Link>
                <p className="text-xs text-gray-600">{[i.color, i.size].filter(Boolean).join(' · ')}</p>
                <p className="text-xs text-gray-600">Qty {i.qty} × {formatPrice(i.price)}</p>
              </div>
              <p className="text-sm font-bold">{formatPrice(i.price * i.qty)}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-4 sm:p-6"><h2 className="mb-2 text-lg font-extrabold">Shipping address</h2><AddressText a={order.shippingAddress} /></section>
        <section className="card p-4 text-sm sm:p-6">
          <h2 className="mb-2 text-lg font-extrabold">Payment summary</h2>
          <p className="mb-2 text-gray-600">{order.paymentMethod} · <strong>{order.paymentStatus}</strong></p>
          <dl className="space-y-1">
            <div className="flex justify-between"><dt>Items total</dt><dd>{formatPrice(order.pricing.mrpTotal)}</dd></div>
            <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>- {formatPrice(order.pricing.discount)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{order.pricing.delivery ? formatPrice(order.pricing.delivery) : 'FREE'}</dd></div>
            <div className="flex justify-between border-t pt-2 text-base font-extrabold"><dt>Order total</dt><dd>{formatPrice(order.pricing.total)}</dd></div>
          </dl>
        </section>
      </div>

      <ConfirmDialog open={confirm} danger title="Cancel this order?" message="The items will be returned to stock and the order cannot be restored." confirmLabel="Yes, cancel order" loading={busy} onConfirm={cancel} onClose={() => setConfirm(false)} />
    </div>
  );
};

export default AccountOrderDetailsPage;
