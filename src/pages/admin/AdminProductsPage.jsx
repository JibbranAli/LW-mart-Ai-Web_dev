import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, EyeOff, Package, Star } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { categoryService } from '../../services/categoryService';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { ProductImage } from '../../components/common/ProductImage';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Pagination } from '../../components/common/Pagination';
import { ConfirmDialog } from '../../components/common/Modal';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { SearchInput, AdminTable } from '../../components/admin/Toolbar';
import { formatPrice } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const AdminProductsPage = () => {
  useDocumentTitle('Products | Admin');
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('');
  const dq = useDebounce(q, 250);
  const categories = useAsync(() => categoryService.getAll({ includeInactive: true }), []);
  const { data, loading, error, reload } = useAsync(() => adminService.listProducts({ q: dq, categoryId, status }), [dq, categoryId, status]);
  const products = useMemo(() => data || [], [data]);
  const { page, setPage, totalPages, pageItems } = usePagination(products, 10);
  const [deleting, setDeleting] = useState(null);
  const catName = (id) => categories.data?.find((c) => c.id === id)?.name || '-';

  const toggleActive = async (p) => {
    await adminService.setProductActive(p.id, !p.active);
    toast.success(p.active ? `${p.name} deactivated and hidden from the store` : `${p.name} is now live`);
    reload();
  };
  const remove = async () => {
    await adminService.deleteProduct(deleting.id);
    toast.success('Product removed');
    setDeleting(null);
    reload();
  };

  return (
    <div>
      <PageHeader title="Products" subtitle={`${products.length} products`} actions={<Link to="/admin/products/new" className="btn-primary"><Plus size={16} /> Add product</Link>} />
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_200px_160px]">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by name, brand or slug" />
        <select className="input" aria-label="Filter by category" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.parentId ? ' ' : ''}{c.name}</option>)}
        </select>
        <select className="input" aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="out">Out of stock</option>
        </select>
      </div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <div className="card"><TableSkeleton /></div> : (
        <>
          <AdminTable columns={['Product', 'Category', 'Price', 'Stock', 'Status', 'Actions']} empty={products.length === 0 && <EmptyState icon={Package} title="No products found" message="Try changing your search or filters." />}>
            {pageItems.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="td">
                  <div className="flex items-center gap-3">
                    <ProductImage src={p.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0"><p className="max-w-[260px] truncate font-semibold">{p.name}</p><p className="text-xs text-gray-500">{p.brand} · {p.slug}</p></div>
                    {p.featured && <Star size={14} className="shrink-0 fill-brand text-brand" aria-label="Featured" />}
                  </div>
                </td>
                <td className="td whitespace-nowrap">{catName(p.categoryId)}</td>
                <td className="td whitespace-nowrap"><span className="font-semibold">{formatPrice(p.price)}</span> <span className="text-xs text-gray-400 line-through">{formatPrice(p.mrp)}</span></td>
                <td className="td"><span className={p.inStock ? '' : 'font-semibold text-red-600'}>{p.inStock ? p.stock : 'Out of stock'}</span></td>
                <td className="td"><StatusBadge status={p.active ? 'Active' : 'Inactive'} /></td>
                <td className="td">
                  <div className="flex gap-1">
                    <Link to={`/admin/products/${p.id}/edit`} className="rounded p-2 hover:bg-gray-100" aria-label={`Edit ${p.name}`} title="Edit"><Pencil size={16} /></Link>
                    <button onClick={() => toggleActive(p)} className="rounded p-2 hover:bg-gray-100" aria-label={p.active ? `Deactivate ${p.name}` : `Activate ${p.name}`} title={p.active ? 'Deactivate' : 'Activate'}>{p.active ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    <button onClick={() => setDeleting(p)} className="rounded p-2 text-red-600 hover:bg-red-50" aria-label={`Delete ${p.name}`} title="Delete"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </AdminTable>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
      <ConfirmDialog open={!!deleting} danger title="Remove this product?" message={`"${deleting?.name}" will be permanently removed. To keep it but hide it from customers, deactivate it instead.`} confirmLabel="Remove product" onConfirm={remove} onClose={() => setDeleting(null)} />
    </div>
  );
};

export default AdminProductsPage;
