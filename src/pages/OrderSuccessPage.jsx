import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, PackageSearch } from 'lucide-react';
import { orderService } from '../services/orderService';
import { useAuthStore } from '../stores/useAuthStore';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { AddressText } from '../components/account/AddressForm';
import { ProductImage } from '../components/common/ProductImage';
import { EmptyState } from '../components/common/EmptyState';
import { PageLoader } from '../components/common/Spinner';
import { addDays, formatDate, formatPrice } from '../utils/format';

const OrderSuccessPage = () => {
  useDocumentTitle('Order confirmed');
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const { data: order, loading } = useAsync(() => orderService.getById(id, user.id), [id]);

  if (loading) return <PageLoader />;
  if (!order) return <div className="container-page py-8"><EmptyState icon={PackageSearch} title="Order not found" message="We could not find this order in your account." actionLabel="View my orders" actionTo="/account/orders" /></div>;

  return (
    <div className="container-page max-w-3xl py-6">
      <div className="card p-6 text-center sm:p-8">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600"><CheckCircle2 size={36} /></span>
        <h1 className="mt-4 text-2xl font-extrabold">Thank you! Your order is placed.</h1>
        <p className="mt-1 text-sm text-gray-600">A confirmation has been sent to {order.customer.email}.</p>
        <div className="mx-auto mt-5 inline-block rounded-xl bg-brand-soft px-6 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Order ID</p>
          <p className="text-2xl font-extrabold tracking-wide" data-testid="order-id">{order.id}</p>
        </div>
        <p className="mt-3 text-sm">Estimated delivery by <strong>{formatDate(addDays(5, new Date(order.createdAt)).toISOString(), { weekday: 'long', day: 'numeric', month: 'long' })}</strong></p>
      </div>

      <div className="card mt-4 p-4 sm:p-6">
        <h2 className="mb-3 text-lg font-extrabold">Order details</h2>
        <ul className="divide-y">
          {order.items.map((i) => (
            <li key={i.variantId} className="flex gap-3 py-3">
              <ProductImage src={i.image} alt={i.name} className="h-16 w-16 rounded-lg object-cover" />
              <div className="min-w-0 flex-1 text-sm"><p className="line-clamp-2 font-medium">{i.name}</p><p className="text-xs text-gray-600">{[i.color, i.size].filter(Boolean).join(' · ')} · Qty {i.qty}</p></div>
              <p className="text-sm font-bold">{formatPrice(i.price * i.qty)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2">
          <div><h3 className="mb-1 text-sm font-bold">Shipping address</h3><AddressText a={order.shippingAddress} /></div>
          <div className="text-sm">
            <h3 className="mb-1 font-bold">Payment</h3>
            <p>{order.paymentMethod} · {order.paymentStatus}</p>
            <dl className="mt-2 space-y-1">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.pricing.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd>{order.pricing.delivery ? formatPrice(order.pricing.delivery) : 'FREE'}</dd></div>
              <div className="flex justify-between border-t pt-1 font-extrabold"><dt>Total to pay</dt><dd>{formatPrice(order.pricing.total)}</dd></div>
            </dl>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Link to={`/account/orders/${order.id}`} className="btn-dark">Track order</Link>
        <Link to="/" className="btn-primary">Continue shopping</Link>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
