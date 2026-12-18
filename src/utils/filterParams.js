// Converts listing filters to/from URL query params so that filtered pages can be
// shared, bookmarked and work with the browser back button.

export const emptyFilters = () => ({
  minPrice: null, maxPrice: null, brand: [], rating: null, discount: null, stock: '', attrs: {},
});

const list = (v) => (v ? v.split(',').filter(Boolean) : []);
const num = (v) => (v !== null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : null);

export const parseFilters = (params) => {
  const f = emptyFilters();
  f.minPrice = num(params.get('minPrice'));
  f.maxPrice = num(params.get('maxPrice'));
  f.brand = list(params.get('brand'));
  f.rating = num(params.get('rating'));
  f.discount = num(params.get('discount'));
  f.stock = params.get('stock') || '';
  params.forEach((value, key) => {
    if (key.startsWith('a_')) f.attrs[key.slice(2)] = list(value);
  });
  return f;
};

// Returns a new URLSearchParams with the filter keys replaced by `filters`.
export const applyFiltersToParams = (params, filters) => {
  const next = new URLSearchParams(params);
  [...next.keys()].forEach((k) => {
    if (['minPrice', 'maxPrice', 'brand', 'rating', 'discount', 'stock'].includes(k) || k.startsWith('a_')) next.delete(k);
  });
  if (filters.minPrice != null) next.set('minPrice', filters.minPrice);
  if (filters.maxPrice != null) next.set('maxPrice', filters.maxPrice);
  if (filters.brand.length) next.set('brand', filters.brand.join(','));
  if (filters.rating) next.set('rating', filters.rating);
  if (filters.discount) next.set('discount', filters.discount);
  if (filters.stock) next.set('stock', filters.stock);
  Object.entries(filters.attrs).forEach(([k, v]) => v.length && next.set(`a_${k}`, v.join(',')));
  next.delete('page');
  return next;
};
