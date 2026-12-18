import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, useLocation } from 'react-router-dom';
import { SlidersHorizontal, SearchX, Search as SearchIcon } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { useAsync } from '../hooks/useAsync';
import { useDebounce } from '../hooks/useDebounce';
import { useCategories } from '../hooks/useCategories';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { Pagination } from '../components/common/Pagination';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import { ProductGridSkeleton } from '../components/common/Skeleton';
import { Drawer } from '../components/common/Modal';
import { ProductCard } from '../components/product/ProductCard';
import { FilterPanel } from '../components/product/FilterPanel';
import { ActiveFilters } from '../components/product/ActiveFilters';
import { SORT_OPTIONS, siteConfig } from '../config/siteConfig';
import { applyFiltersToParams, emptyFilters, parseFilters } from '../utils/filterParams';

const ProductListingPage = () => {
  const { slug } = useParams();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const tree = useCategories();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isSearch = pathname === '/search';
  const q = params.get('q') || '';
  const categorySlug = slug || params.get('category') || '';
  const sort = params.get('sort') || 'popularity';
  const page = Number(params.get('page')) || 1;
  const within = params.get('within') || '';
  const paramString = params.toString();
  const filters = useMemo(() => parseFilters(params), [paramString]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Search within products" box
  const [withinText, setWithinText] = useState(within);
  const debouncedWithin = useDebounce(withinText, 350);
  useEffect(() => setWithinText(within), [pathname, categorySlug, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateParams = (patch, replace = false) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === null || v === '' || v === undefined ? next.delete(k) : next.set(k, v)));
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace });
  };

  useEffect(() => {
    if (debouncedWithin !== within) updateParams({ within: debouncedWithin }, true);
  }, [debouncedWithin]); // eslint-disable-line react-hooks/exhaustive-deps

  const setFilters = (f) => setParams(applyFiltersToParams(params, f));
  const clearFilters = () => setParams(applyFiltersToParams(params, emptyFilters()));

  const category = useAsync(() => (categorySlug ? categoryService.getBySlug(categorySlug) : Promise.resolve(null)), [categorySlug]);
  const trail = useAsync(() => (categorySlug ? categoryService.getBreadcrumb(categorySlug) : Promise.resolve([])), [categorySlug]);
  const options = useAsync(() => productService.getFilterOptions(categorySlug || undefined, q), [categorySlug, q]);
  const results = useAsync(
    () => productService.list({ categorySlug: categorySlug || undefined, q, within, filters, sort, page, pageSize: siteConfig.pageSize }),
    [categorySlug, q, within, sort, page, paramString],
  );

  const unknownCategory = categorySlug && !category.loading && !category.data;
  const title = isSearch ? (q ? `Results for "${q}"` : 'Search') : category.data?.name || 'All Products';
  useDocumentTitle(unknownCategory ? 'Category not found' : title);

  // Category links shown in the filter sidebar.
  const basePath = slug ? null : pathname;
  const categoryLinks = useMemo(() => {
    const link = (c) => {
      if (basePath) {
        const next = new URLSearchParams();
        if (q) next.set('q', q);
        next.set('category', c.slug);
        return `${basePath}?${next}`;
      }
      return `/category/${c.slug}`;
    };
    const rows = [{ label: 'All categories', to: basePath ? `${basePath}${q ? `?q=${encodeURIComponent(q)}` : ''}` : '/products', active: !categorySlug, depth: 0 }];
    const walk = (nodes, depth) => nodes.forEach((c) => { rows.push({ label: c.name, to: link(c), active: c.slug === categorySlug, depth }); walk(c.children, depth + 1); });
    walk(tree, 0);
    return rows;
  }, [tree, categorySlug, basePath, q]);

  const crumbs = [{ label: 'Home', to: '/' }];
  if (isSearch) crumbs.push({ label: 'Search' });
  else if (!categorySlug) crumbs.push({ label: 'All Products' });
  else (trail.data || []).forEach((t, i, arr) => crumbs.push({ label: t.name, to: i < arr.length - 1 ? `/category/${t.slug}` : undefined }));

  if (unknownCategory) {
    return (
      <div className="container-page py-8">
        <EmptyState icon={SearchX} title="Category not found" message="This category does not exist or is no longer available." actionLabel="Browse all products" actionTo="/products" />
      </div>
    );
  }

  const sidebar = (
    <FilterPanel options={options.data} filters={filters} onChange={setFilters} onClear={clearFilters} categoryLinks={categoryLinks} />
  );
  const data = results.data;
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(emptyFilters());

  return (
    <div className="container-page py-4">
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="card sticky top-[132px] hidden max-h-[calc(100vh-148px)] self-start overflow-y-auto p-4 lg:block" aria-label="Filters">
          {sidebar}
        </aside>

        <section>
          <div className="card mb-3 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold sm:text-2xl">{title}</h1>
                <p className="text-sm text-gray-600" aria-live="polite">
                  {results.loading && !data ? 'Loading products...' : `${data?.total ?? 0} ${data?.total === 1 ? 'product' : 'products'} found`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn-outline lg:hidden" onClick={() => setDrawerOpen(true)}>
                  <SlidersHorizontal size={16} /> Filters
                </button>
                <label className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-2.5 text-sm text-gray-600 focus-within:ring-2 focus-within:ring-brand/40">
                  <input type="checkbox" className="accent-brand" checked={filters.stock === 'in'} onChange={(e) => setFilters({ ...filters, stock: e.target.checked ? 'in' : '' })} />
                  <span className="py-2 text-ink">In stock only</span>
                </label>
                <select value={sort} onChange={(e) => updateParams({ sort: e.target.value === 'popularity' ? '' : e.target.value })} aria-label="Sort products" className="input !w-auto">
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>Sort: {o.label}</option>)}
                </select>
              </div>
            </div>
            <div className="relative mt-3">
              <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={withinText} onChange={(e) => setWithinText(e.target.value)} type="search" placeholder={`Search within ${categorySlug ? category.data?.name || 'category' : 'products'}`} aria-label="Search within products" className="input !pl-9" />
            </div>
          </div>

          <ActiveFilters filters={filters} options={options.data} onChange={setFilters} onClear={clearFilters} />

          {results.error ? (
            <ErrorState message={results.error.message} onRetry={results.reload} />
          ) : results.loading && !data ? (
            <ProductGridSkeleton count={8} />
          ) : data.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No products match your search"
              message={hasFilters || within ? 'Try removing some filters or using different keywords.' : 'We could not find anything here yet. Try another category.'}
              actionLabel={hasFilters || within ? 'Clear all filters' : 'Browse all products'}
              onAction={hasFilters || within ? () => { setWithinText(''); setParams(new URLSearchParams(q ? { q } : {})); } : undefined}
              actionTo={hasFilters || within ? undefined : '/products'}
            />
          ) : (
            <div className={results.loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => updateParams({ page: p === 1 ? '' : p }, false)} />
            </div>
          )}
        </section>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Filters"
        footer={<button className="btn-primary w-full" onClick={() => setDrawerOpen(false)}>Show {data?.total ?? ''} results</button>}
      >
        <div className="p-4">{sidebar}</div>
      </Drawer>
    </div>
  );
};

export default ProductListingPage;
