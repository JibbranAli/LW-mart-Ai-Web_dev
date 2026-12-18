import { Link, useParams } from 'react-router-dom';
import { UserX } from 'lucide-react';
import { customerService } from '../../services/customerService';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AddressText } from '../../components/account/AddressForm';
import { StatCard } from '../../components/admin/StatCard';
import { AdminTable } from '../../components/admin/Toolbar';
import { EmptyState } from '../../components/common/EmptyState';
import { PageLoader } from '../../components/common/Spinner';
import { Button } from '../../components/common/Button';
import { ShoppingBag, IndianRupee, CalendarDays } from 'lucide-react';
import { formatDate, formatPrice } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const AdminCustomerDetailsPage = () => {
  const { id } = useParams();
  const { data: c, loading, reload } = useAsync(() => customerService.getCustomer(id), [id]);
  useDocumentTitle(c ? `${c.name} | Admin` : 'Customer | Admin');

  if (loading) return <PageLoader />;
  if (!c) return <EmptyState icon={UserX} title="Customer not found" actionLabel="Back to customers" actionTo="/admin/customers" />;

  const toggle = async () => {
    const next = c.status === 'Suspended' ? 'Active' : 'Suspended';
    await customerService.setStatus(c.id, next);
    toast.success(`${c.name} is now ${next.toLowerCase()}`);
    reload();
  };

  return (
    <div className="space-y-4">
      <PageHeader title={c.name} subtitle={c.email} actions={<><Link to="/admin/customers" className="btn-outline">Back to customers</Link><Button variant={c.status === 'Suspended' ? 'primary' : 'danger'} onClick={toggle}>{c.status === 'Suspended' ? 'Activate account' : 'Suspend account'}</Button></>} />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={ShoppingBag} label="Total orders" value={c.totalOrders} tone="purple" />
        <StatCard icon={IndianRupee} label="Total spending" value={formatPrice(c.totalSpent)} tone="brand" hint="Excludes cancelled orders" />
        <StatCard icon={CalendarDays} label="Last active" value={formatDate(c.lastActiveAt)} tone="blue" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <section className="card p-4 text-sm">
            <h2 className="mb-2 font-extrabold">Profile</h2>
            <dl className="space-y-2">
              <div><dt className="text-xs text-gray-500">Status</dt><dd><StatusBadge status={c.status} /></dd></div>
              <div><dt className="text-xs text-gray-500">Phone</dt><dd>{c.phone || '-'}</dd></div>
              <div><dt className="text-xs text-gray-500">Registered</dt><dd>{formatDate(c.createdAt)}</dd></div>
            </dl>
          </section>
          <section className="card p-4">
            <h2 className="mb-2 font-extrabold">Addresses</h2>
            {c.addresses.length === 0 ? <p className="text-sm text-gray-600">No saved addresses.</p> : <div className="space-y-3">{c.addresses.map((a) => <div key={a.id} className="rounded-lg border p-3"><p className="mb-1 text-xs font-semibold text-gray-500">{a.label}{a.isDefault ? ' · Default' : ''}</p><AddressText a={a} /></div>)}</div>}
          </section>
        </div>
        <section>
          <h2 className="mb-2 text-lg font-extrabold">Order history</h2>
          <AdminTable columns={['Order', 'Date', 'Items', 'Amount', 'Status']} empty={c.orders.length === 0 && <p className="p-6 text-center text-sm text-gray-600">This customer has not placed any orders.</p>}>
            {c.orders.map((o) => (
              <tr key={o.id} className="hover:bg-gray-50">
                <td className="td"><Link to={`/admin/orders/${o.id}`} className="link font-semibold">{o.id}</Link></td>
                <td className="td whitespace-nowrap">{formatDate(o.createdAt)}</td>
                <td className="td">{o.items.reduce((n, i) => n + i.qty, 0)}</td>
                <td className="td font-semibold">{formatPrice(o.pricing.total)}</td>
                <td className="td"><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </AdminTable>
        </section>
      </div>
    </div>
  );
};

export default AdminCustomerDetailsPage;
