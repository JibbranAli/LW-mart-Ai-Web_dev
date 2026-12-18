import { Link } from 'react-router-dom';
import { Package, PackageCheck, Users, UserCheck, ShoppingBag, Clock, Truck, PackageX, IndianRupee, AlertTriangle } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { StatCard } from '../../components/admin/StatCard';
import { AdminTable } from '../../components/admin/Toolbar';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ErrorState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';
import { formatDate, formatPrice, formatNumber } from '../../utils/format';

const AdminDashboardPage = () => {
  useDocumentTitle('Admin dashboard');
  const { data: s, loading, error, reload } = useAsync(() => adminService.getStats(), []);
  const inventory = useAsync(() => adminService.listInventory(), []);
  const settings = useAsync(() => adminService.getSettings(), []);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const threshold = settings.data?.lowStockThreshold ?? 5;
  const low = (inventory.data || []).filter((p) => p.active && p.inStock && p.variants.some((v) => v.stock > 0 && v.stock <= threshold));

  const cards = s && [
    [Package, 'Total products', formatNumber(s.totalProducts), 'navy'],
    [PackageCheck, 'Active products', formatNumber(s.activeProducts), 'green'],
    [Users, 'Registered customers', formatNumber(s.totalCustomers), 'blue'],
    [UserCheck, 'Active customers', formatNumber(s.activeCustomers), 'green'],
    [ShoppingBag, 'Total orders', formatNumber(s.totalOrders), 'purple'],
    [Clock, 'Pending orders', formatNumber(s.pendingOrders), 'brand'],
    [Truck, 'Delivered orders', formatNumber(s.deliveredOrders), 'green'],
    [PackageX, 'Out-of-stock products', formatNumber(s.outOfStock), 'red'],
    [IndianRupee, 'Total order revenue', formatPrice(s.revenue), 'brand', 'Excludes cancelled orders'],
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="A quick look at how LW Mart is doing." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-24" />) : cards.map(([icon, label, value, tone, hint]) => <StatCard key={label} icon={icon} label={label} value={value} tone={tone} hint={hint} />)}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section>
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-extrabold">Recent orders</h2><Link to="/admin/orders" className="link text-sm">View all</Link></div>
          <AdminTable columns={['Order', 'Customer', 'Date', 'Amount', 'Status']}>
            {(s?.recentOrders || []).map((o) => (
              <tr key={o.id} className="hover:bg-gray-50">
                <td className="td"><Link to={`/admin/orders/${o.id}`} className="link font-semibold">{o.id}</Link></td>
                <td className="td">{o.customer.name}</td>
                <td className="td whitespace-nowrap">{formatDate(o.createdAt)}</td>
                <td className="td font-semibold">{formatPrice(o.pricing.total)}</td>
                <td className="td"><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </AdminTable>
        </section>
        <section>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold"><AlertTriangle size={18} className="text-brand-dark" /> Low stock alerts</h2>
          <div className="card divide-y">
            {low.length === 0 ? <p className="p-4 text-sm text-gray-600">No low-stock products right now.</p> : low.slice(0, 6).map((p) => (
              <Link key={p.id} to="/admin/inventory" className="flex items-center justify-between gap-2 p-3 text-sm hover:bg-gray-50">
                <span className="truncate">{p.brand} {p.name}</span>
                <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{p.variants.filter((v) => v.stock > 0 && v.stock <= threshold).length} variant(s) low</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
