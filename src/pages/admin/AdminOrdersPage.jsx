import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ShoppingBag } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { SearchInput, AdminTable } from '../../components/admin/Toolbar';
import { ORDER_STATUSES } from '../../config/siteConfig';
import { formatDate, formatPrice } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const AdminOrdersPage = () => {
  useDocumentTitle('Orders | Admin');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const dq = useDebounce(q, 250);
  const { data, loading, error, reload } = useAsync(() => orderService.listAll({ q: dq, status }), [dq, status]);
  const orders = data || [];
  const { page, setPage, totalPages, pageItems } = usePagination(orders, 10);

  const change = async (order, next) => {
    try {
      await orderService.updateStatus(order.id, next);
      toast.success(`${order.id} marked as ${next}`);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle={`${orders.length} orders`} />
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_200px]">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by order ID, customer name or email" />
        <select className="input" aria-label="Filter by order status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <div className="card"><TableSkeleton /></div> : (
        <>
          <AdminTable columns={['Order', 'Customer', 'Products', 'Amount', 'Payment', 'Date', 'Status', '']} empty={orders.length === 0 && <EmptyState icon={ShoppingBag} title="No orders found" message="Orders will appear here as customers place them." />}>
            {pageItems.map((o) => {
              const locked = ['Delivered', 'Cancelled'].includes(o.status);
              return (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="td"><Link to={`/admin/orders/${o.id}`} className="link font-semibold">{o.id}</Link></td>
                  <td className="td"><p className="font-medium">{o.customer.name}</p><p className="text-xs text-gray-500">{o.customer.email}</p></td>
                  <td className="td"><p className="max-w-[200px] truncate">{o.items[0].name}</p>{o.items.length > 1 && <p className="text-xs text-gray-500">+{o.items.length - 1} more</p>}</td>
                  <td className="td whitespace-nowrap font-semibold">{formatPrice(o.pricing.total)}</td>
                  <td className="td"><p className="whitespace-nowrap text-xs">{o.paymentMethod}</p><StatusBadge status={o.paymentStatus} /></td>
                  <td className="td whitespace-nowrap">{formatDate(o.createdAt)}</td>
                  <td className="td">
                    <select aria-label={`Change status of ${o.id}`} value={o.status} disabled={locked} onChange={(e) => change(o, e.target.value)} className="input !w-32 !py-1.5 text-xs font-semibold">
                      {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="td"><Link to={`/admin/orders/${o.id}`} className="rounded p-2 hover:bg-gray-100" aria-label={`View ${o.id}`}><Eye size={16} className="inline" /></Link></td>
                </tr>
              );
            })}
          </AdminTable>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
};

export default AdminOrdersPage;
