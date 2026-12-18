import { Link } from 'react-router-dom';
import { Package, MapPinned, Heart } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useWishlistStore } from '../../stores/useWishlistStore';
import { useForm } from '../../hooks/useForm';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { authService } from '../../services/authService';
import { orderService } from '../../services/orderService';
import { customerService } from '../../services/customerService';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { validators } from '../../utils/validators';
import { formatDate, formatPrice } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const AccountProfilePage = () => {
  useDocumentTitle('My profile');
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const wishCount = useWishlistStore((s) => s.ids.length);
  const orders = useAsync(() => orderService.getMyOrders(user.id), [user.id]);
  const addresses = useAsync(() => customerService.getAddresses(user.id), [user.id]);

  const { values, errors, handleChange, handleSubmit, submitting, formError } = useForm(
    { name: user.name, email: user.email, phone: user.phone || '' },
    { name: (v) => (v.trim().length < 2 ? 'Enter your full name' : ''), email: validators.email, phone: validators.phone },
    async (v) => {
      setUser(await authService.updateProfile(user.id, v));
      toast.success('Profile updated');
    },
  );

  const stat = (Icon, label, value, to) => (
    <Link to={to} className="card flex items-center gap-3 p-4 hover:shadow-md">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand-dark"><Icon size={22} /></span>
      <span><span className="block text-xl font-extrabold">{value}</span><span className="text-xs text-gray-600">{label}</span></span>
    </Link>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">My profile</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        {stat(Package, 'Orders placed', orders.data?.length ?? '-', '/account/orders')}
        {stat(MapPinned, 'Saved addresses', addresses.data?.length ?? '-', '/account/addresses')}
        {stat(Heart, 'Wishlist items', wishCount, '/wishlist')}
      </div>

      <section className="card p-4 sm:p-6">
        <h2 className="mb-1 text-lg font-extrabold">Personal information</h2>
        <p className="mb-4 text-xs text-gray-500">Member since {formatDate(user.createdAt)}</p>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormAlert>{formError}</FormAlert>
          <FormField label="Full name" name="name" value={values.name} onChange={handleChange} error={errors.name} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Email" name="email" type="email" value={values.email} onChange={handleChange} error={errors.email} />
            <FormField label="Mobile number" name="phone" type="tel" inputMode="numeric" maxLength={10} value={values.phone} onChange={handleChange} error={errors.phone} />
          </div>
          <Button type="submit" loading={submitting}>Save changes</Button>
        </form>
      </section>

      <section className="card p-4 sm:p-6">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">Recent orders</h2><Link to="/account/orders" className="link text-sm">View all</Link></div>
        {orders.loading ? <p className="text-sm text-gray-500">Loading orders...</p> : orders.data.length === 0 ? <p className="text-sm text-gray-600">You have not placed any orders yet.</p> : (
          <ul className="divide-y">
            {orders.data.slice(0, 3).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <Link to={`/account/orders/${o.id}`} className="link font-semibold">{o.id}</Link>
                <span className="text-gray-600">{formatDate(o.createdAt)}</span>
                <span className="font-semibold">{formatPrice(o.pricing.total)}</span>
                <StatusBadge status={o.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default AccountProfilePage;
