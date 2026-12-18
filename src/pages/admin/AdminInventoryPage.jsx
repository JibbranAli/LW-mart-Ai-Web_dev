import { Fragment, useMemo, useState } from 'react';
import { AlertTriangle, Boxes, PackageX, Save } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { categoryService } from '../../services/categoryService';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { ProductImage } from '../../components/common/ProductImage';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { StatCard } from '../../components/admin/StatCard';
import { SearchInput, AdminTable } from '../../components/admin/Toolbar';
import { toast } from '../../stores/useUIStore';

const Pill = ({ tone, children }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{children}</span>;

const AdminInventoryPage = () => {
  useDocumentTitle('Inventory | Admin');
  const [q, setQ] = useState('');
  const [view, setView] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [drafts, setDrafts] = useState({});
  const dq = useDebounce(q, 250);

  const inv = useAsync(() => adminService.listInventory(), []);
  const settings = useAsync(() => adminService.getSettings(), []);
  const categories = useAsync(() => categoryService.getAll({ includeInactive: true }), []);
  const threshold = settings.data?.lowStockThreshold ?? 5;

  const stateOf = (stock) => (stock <= 0 ? 'out' : stock <= threshold ? 'low' : 'ok');
  const products = inv.data || [];
  const lowCount = products.filter((p) => p.variants.some((v) => stateOf(v.stock) === 'low')).length;
  const outCount = products.filter((p) => !p.inStock).length;
  const units = products.reduce((s, p) => s + p.stock, 0);

  const filtered = useMemo(() => {
    const term = dq.trim().toLowerCase();
    const cats = categories.data || [];
    return products.filter((p) => {
      if (term && !`${p.name} ${p.brand} ${p.variants.map((v) => v.sku).join(' ')}`.toLowerCase().includes(term)) return false;
      if (categoryId) {
        const cat = cats.find((c) => c.id === p.categoryId);
        if (p.categoryId !== categoryId && cat?.parentId !== categoryId) return false;
      }
      if (view === 'out') return !p.inStock || p.variants.some((v) => v.stock <= 0);
      if (view === 'low') return p.variants.some((v) => stateOf(v.stock) === 'low');
      return true;
    });
  }, [products, dq, view, categoryId, categories.data, threshold]); // eslint-disable-line react-hooks/exhaustive-deps

  const { page, setPage, totalPages, pageItems } = usePagination(filtered, 8);

  const save = async (product, variant) => {
    const value = drafts[variant.id];
    try {
      await adminService.updateVariantStock(product.id, variant.id, value);
      toast.success(`Stock updated: ${product.name} (${[variant.color, variant.size].filter(Boolean).join(', ')}) now ${value}`);
      setDrafts(({ [variant.id]: _, ...rest }) => rest);
      inv.reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Inventory" subtitle={`Low-stock alert at ${threshold} units or fewer. Change this in Settings.`} />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard icon={Boxes} label="Units in stock" value={units.toLocaleString('en-IN')} tone="navy" />
        <StatCard icon={AlertTriangle} label="Products with low stock" value={lowCount} tone="brand" />
        <StatCard icon={PackageX} label="Out-of-stock products" value={outCount} tone="red" />
      </div>
      {lowCount > 0 && view !== 'low' && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900" role="status">
          <span><strong>{lowCount}</strong> product(s) have variants running low.</span>
          <button className="font-semibold underline" onClick={() => { setView('low'); setPage(1); }}>Show low-stock items</button>
        </div>
      )}
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_200px_180px]">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by product, brand or SKU" />
        <select className="input" aria-label="Filter by category" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.parentId ? ' ' : ''}{c.name}</option>)}
        </select>
        <select className="input" aria-label="Filter by stock level" value={view} onChange={(e) => { setView(e.target.value); setPage(1); }}>
          <option value="">All stock levels</option><option value="low">Low stock</option><option value="out">Out of stock</option>
        </select>
      </div>
      {inv.error ? <ErrorState message={inv.error.message} onRetry={inv.reload} /> : inv.loading ? <div className="card"><TableSkeleton /></div> : (
        <>
          <AdminTable columns={['Product / variant', 'SKU', 'Status', 'Stock', 'Update']} empty={filtered.length === 0 && <EmptyState icon={Boxes} title="No inventory matches" message="Try a different search or filter." />}>
            {pageItems.map((p) => (
              <Fragment key={p.id}>
                <tr className="bg-gray-50">
                  <td className="td" colSpan={2}>
                    <div className="flex items-center gap-3"><ProductImage src={p.images[0]} alt="" className="h-10 w-10 rounded object-cover" /><div><p className="font-bold">{p.brand} {p.name}</p>{!p.active && <span className="text-xs text-gray-500">Inactive product</span>}</div></div>
                  </td>
                  <td className="td">{!p.inStock ? <Pill tone="bg-red-100 text-red-700">Out of stock</Pill> : p.variants.some((v) => stateOf(v.stock) === 'low') ? <Pill tone="bg-amber-100 text-amber-800">Low stock</Pill> : <Pill tone="bg-green-100 text-green-800">In stock</Pill>}</td>
                  <td className="td font-bold" colSpan={2}>Total: {p.stock} units</td>
                </tr>
                {p.variants.map((v) => {
                  const st = stateOf(v.stock);
                  const draft = drafts[v.id];
                  return (
                    <tr key={v.id}>
                      <td className="td pl-12 text-gray-700">{[v.color, v.size].filter(Boolean).join(' / ') || 'Default'}</td>
                      <td className="td text-xs text-gray-500">{v.sku}</td>
                      <td className="td">{st === 'out' ? <Pill tone="bg-red-100 text-red-700">Out</Pill> : st === 'low' ? <Pill tone="bg-amber-100 text-amber-800">Low</Pill> : <Pill tone="bg-green-100 text-green-800">OK</Pill>}</td>
                      <td className="td font-semibold">{v.stock}</td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <input type="number" min="0" aria-label={`New stock for ${p.name} ${v.color} ${v.size}`} className="input !w-24 !py-1.5" value={draft ?? ''} placeholder={String(v.stock)} onChange={(e) => setDrafts({ ...drafts, [v.id]: e.target.value })} />
                          <button className="btn-dark btn-sm" disabled={draft === undefined || draft === ''} onClick={() => save(p, v)}><Save size={13} /> Save</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </AdminTable>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
};

export default AdminInventoryPage;
