import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Users } from 'lucide-react';
import { customerService } from '../../services/customerService';
import { useAsync } from '../../hooks/useAsync';
import { usePagination } from '../../hooks/usePagination';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { SearchInput, AdminTable } from '../../components/admin/Toolbar';
import { formatDate, formatPrice } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const AdminCustomersPage = () => {
  useDocumentTitle('Customers | Admin');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useAsync(() => customerService.listCustomers(), []);
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter((c) => (!status || c.status === status) && (!term || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(term))).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [data, q, status]);
  const { page, setPage, totalPages, pageItems } = usePagination(list, 10);

  const toggle = async (c) => {
    const next = c.status === 'Suspended' ? 'Active' : 'Suspended';
    await customerService.setStatus(c.id, next);
    toast.success(`${c.name} is now ${next.toLowerCase()}`);
    reload();
  };

  return (
    <div>
      <PageHeader title="Customers" subtitle={`${list.length} customers`} />
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_200px]">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by name, email or phone" />
        <select className="input" aria-label="Filter by account status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All accounts</option><option>Active</option><option>Inactive</option><option>Suspended</option>
        </select>
      </div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <div className="card"><TableSkeleton /></div> : (
        <>
          <AdminTable columns={['Customer', 'Registered', 'Last active', 'Status', 'Orders', 'Total spent', 'Actions']} empty={list.length === 0 && <EmptyState icon={Users} title="No customers found" message="Try a different search or filter." />}>
            {pageItems.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="td"><Link to={`/admin/customers/${c.id}`} className="link font-semibold">{c.name}</Link><p className="text-xs text-gray-500">{c.email}</p></td>
                <td className="td whitespace-nowrap">{formatDate(c.createdAt)}</td>
                <td className="td whitespace-nowrap">{formatDate(c.lastActiveAt)}</td>
                <td className="td"><StatusBadge status={c.status} /></td>
                <td className="td">{c.totalOrders}</td>
                <td className="td whitespace-nowrap font-semibold">{formatPrice(c.totalSpent)}</td>
                <td className="td">
                  <div className="flex items-center gap-1">
                    <Link to={`/admin/customers/${c.id}`} className="rounded p-2 hover:bg-gray-100" aria-label={`View ${c.name}`}><Eye size={16} /></Link>
                    <button onClick={() => toggle(c)} className="btn-outline btn-sm">{c.status === 'Suspended' ? 'Activate' : 'Suspend'}</button>
                  </div>
                </td>
              </tr>
            ))}
          </AdminTable>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
};

export default AdminCustomersPage;
