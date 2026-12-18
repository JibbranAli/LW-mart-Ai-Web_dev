// Storefront catalogue. Same functions and shapes as ../productService.js.
// Filtering, sorting and paging run in the database (rpc search_products / product_filter_options).
import { getSupabase, unwrap } from './client';
import { mapProduct, mapReview } from './mappers';
import { FILTER_GROUPS, getFilterGroup } from '../../config/filterConfig';

const sb = () => getSupabase();

const SIZE_ORDER = ['Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
const sortOptionValues = (a, b) => {
  const ia = SIZE_ORDER.indexOf(a);
  const ib = SIZE_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
};

// Every attribute key any filter group can use (the server counts only what it is asked for).
const ALL_ATTR_KEYS = [...new Set(Object.values(FILTER_GROUPS).flatMap((g) => g.filters.map((f) => f.key)))];

const search = async (params) => {
  const res = unwrap(await sb().rpc('search_products', { p_params: params }));
  return { ...res, items: res.items.map(mapProduct) };
};

// Active products only, even when an admin is signed in.
const catalog = () => sb().from('product_catalog').select('*').eq('active', true);

export const productService = {
  /**
   * @param {{categorySlug?:string,q?:string,within?:string,filters?:object,sort?:string,page?:number,pageSize?:number}} params
   * @returns {Promise<{items:object[], total:number, page:number, pageSize:number, totalPages:number}>}
   */
  async list({ categorySlug, q = '', within = '', filters = {}, sort = 'popularity', page = 1, pageSize = 12 } = {}) {
    return search({ categorySlug: categorySlug || null, q, within, filters, sort, page, pageSize });
  },

  async getBySlug(slug) {
    const row = unwrap(await catalog().eq('slug', slug).maybeSingle());
    return row ? mapProduct(row) : null;
  },

  async getById(id) {
    const row = unwrap(await catalog().eq('id', id).maybeSingle());
    return row ? mapProduct(row) : null;
  },

  // Keeps the order of `ids`; unknown or inactive ids are dropped.
  async getByIds(ids) {
    if (!ids.length) return [];
    const rows = unwrap(await catalog().in('id', ids)).map(mapProduct);
    return ids.map((id) => rows.find((p) => p.id === id)).filter(Boolean);
  },

  async suggest(q, categorySlug) {
    if (q.trim().length < 2) return { products: [], categories: [] };
    const [found, cats] = await Promise.all([
      search({ q, categorySlug: categorySlug || null, sort: 'popularity', page: 1, pageSize: 6 }),
      sb().from('categories').select('slug, name').eq('active', true).ilike('name', `%${q.trim().replace(/[%_\\]/g, (c) => `\\${c}`)}%`).limit(3),
    ]);
    return {
      products: found.items.map((p) => ({ id: p.id, slug: p.slug, name: `${p.brand} ${p.name}`, image: p.images[0], price: p.price })),
      categories: unwrap(cats).map((c) => ({ slug: c.slug, name: c.name })),
    };
  },

  async getFilterOptions(categorySlug, q = '') {
    const raw = unwrap(await sb().rpc('product_filter_options', { p_category_slug: categorySlug || null, p_q: q, p_keys: ALL_ATTR_KEYS }));
    const group = getFilterGroup(raw.groupKey);
    const toOptions = (list, fixed) => {
      const counts = new Map((list || []).map((o) => [o.value, o.count]));
      const values = fixed ? [...fixed] : [...counts.keys()];
      return values.sort(sortOptionValues).map((value) => ({ value, count: counts.get(value) || 0 }));
    };
    const attrs = {};
    group.filters.forEach((f) => {
      attrs[f.key] = toOptions(raw.attrs[f.key], f.fixedOptions || null);
    });
    return {
      groupKey: raw.groupKey || null,
      filters: group.filters,
      brands: toOptions(raw.brands),
      attrs,
      price: { min: Number(raw.price.min) || 0, max: Number(raw.price.max) || 0 },
    };
  },

  async getHomeSections() {
    const top = (params) => search({ page: 1, pageSize: 10, ...params }).then((r) => r.items);
    const [deals, smartphones, laptops, mens, womens, bestSellers, recommendedRows, featuredRows] = await Promise.all([
      top({ sort: 'discount', filters: { stock: 'in' } }),
      top({ categorySlug: 'mobile-phones', sort: 'popularity' }),
      top({ categorySlug: 'laptops', sort: 'rating' }),
      top({ categorySlug: 'mens-clothing', sort: 'popularity' }),
      top({ categorySlug: 'womens-clothing', sort: 'popularity' }),
      top({ sort: 'popularity', filters: { stock: 'in' } }),
      catalog().eq('in_stock', true).or('featured.eq.true,rating.gte.4.4').order('rating', { ascending: false }).order('review_count', { ascending: false }).limit(10),
      catalog().eq('in_stock', true).eq('featured', true).order('sold', { ascending: false }).limit(5),
    ]);
    return {
      deals, smartphones, laptops, mens, womens, bestSellers,
      recommended: unwrap(recommendedRows).map(mapProduct),
      featured: unwrap(featuredRows).map(mapProduct),
    };
  },

  async getRelated(product, limit = 8) {
    const rows = unwrap(await catalog().eq('category_id', product.categoryId).neq('id', product.id).limit(60));
    return rows
      .map(mapProduct)
      .sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
      .slice(0, limit);
  },

  // Real customer reviews, newest first. Empty until customers write some.
  async getReviews(product) {
    const rows = unwrap(await sb().from('reviews').select('*').eq('product_id', product.id).order('created_at', { ascending: false }).limit(50));
    return rows.map(mapReview);
  },

  // Extra (not in the mock): the signed-in customer writes or edits their review.
  async saveReview(productId, { rating, title = '', body = '' }) {
    const { data: auth } = await sb().auth.getUser();
    if (!auth.user) throw new Error('Please sign in to write a review');
    const existing = unwrap(await sb().from('reviews').select('id').eq('product_id', productId).eq('user_id', auth.user.id).maybeSingle());
    const payload = { rating: Math.round(Number(rating)), title: title.trim(), body: body.trim() };
    const row = existing
      ? unwrap(await sb().from('reviews').update(payload).eq('id', existing.id).select('*').single())
      : unwrap(await sb().from('reviews').insert({ ...payload, product_id: productId, user_id: auth.user.id }).select('*').single());
    return mapReview(row);
  },
};
