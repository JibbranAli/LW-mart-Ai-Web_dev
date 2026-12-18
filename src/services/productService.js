import { env } from '../config/env';
import { productService as liveProductService } from './supabase/productService';
import { productsSeed } from '../mockData/products';
import { makeReviews } from '../mockData/reviews';
import { storageService } from './storageService';
import { categoryService, collectIds } from './categoryService';
import { categoriesSeed } from '../mockData/categories';
import { getFilterGroup } from '../config/filterConfig';
import { delay } from '../utils/delay';
import { discountPercent } from '../utils/format';

// ---- internal storage helpers (also used by adminService) -----------------

export const loadProducts = () => storageService.collection('products', productsSeed);
export const saveProducts = (list) => storageService.saveCollection('products', list);

// Adds computed fields. Stock is always the sum of the variant stock.
export const withComputed = (p) => {
  const stock = p.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
  return { ...p, stock, inStock: stock > 0, discount: discountPercent(p.mrp, p.price) };
};

const loadCategories = () => storageService.collection('categories', categoriesSeed);

const asArray = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);

const SIZE_ORDER = ['Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
const sortOptionValues = (a, b) => {
  const ia = SIZE_ORDER.indexOf(a);
  const ib = SIZE_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  return a.localeCompare(b, undefined, { numeric: true });
};

// ---- filtering / sorting --------------------------------------------------

const matchesSearch = (p, q, categories) => {
  const category = categories.find((c) => c.id === p.categoryId);
  const haystack = [p.name, p.brand, category?.name, ...(p.tags || [])].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
};

const matchesWithin = (p, text) => {
  const haystack = [p.name, p.brand, ...(p.tags || []), ...Object.values(p.attributes).flat()].join(' ').toLowerCase();
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
};

const applyFilters = (products, f = {}) =>
  products.filter((p) => {
    if (f.minPrice != null && p.price < f.minPrice) return false;
    if (f.maxPrice != null && p.price > f.maxPrice) return false;
    if (f.brand?.length && !f.brand.includes(p.brand)) return false;
    if (f.rating && p.rating < f.rating) return false;
    if (f.discount && p.discount < f.discount) return false;
    if (f.stock === 'in' && !p.inStock) return false;
    if (f.stock === 'out' && p.inStock) return false;
    for (const [key, wanted] of Object.entries(f.attrs || {})) {
      if (!wanted.length) continue;
      const have = asArray(p.attributes[key]);
      if (!wanted.some((w) => have.includes(w))) return false;
    }
    return true;
  });

const SORTERS = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  popularity: (a, b) => b.sold - a.sold,
  discount: (a, b) => b.discount - a.discount,
};

const scopedProducts = (categorySlug, { includeInactive = false } = {}) => {
  const categories = loadCategories();
  let products = loadProducts().map(withComputed);
  if (!includeInactive) products = products.filter((p) => p.active);
  if (categorySlug) {
    const cat = categories.find((c) => c.slug === categorySlug);
    const ids = cat ? collectIds(categories, cat.id) : [];
    products = products.filter((p) => ids.includes(p.categoryId));
  }
  return { products, categories };
};

// ---- public API -----------------------------------------------------------

const mockProductService = {
  /**
   * @param {{categorySlug?:string,q?:string,within?:string,filters?:object,sort?:string,page?:number,pageSize?:number}} params
   * @returns {Promise<{items:object[], total:number, page:number, pageSize:number, totalPages:number}>}
   */
  async list({ categorySlug, q = '', within = '', filters = {}, sort = 'popularity', page = 1, pageSize = 12 } = {}) {
    await delay(350);
    const { products, categories } = scopedProducts(categorySlug);
    let result = products;
    if (q.trim()) result = result.filter((p) => matchesSearch(p, q, categories));
    if (within.trim()) result = result.filter((p) => matchesWithin(p, within));
    result = applyFilters(result, filters).sort(SORTERS[sort] || SORTERS.popularity);
    const total = result.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, page), totalPages);
    return { items: result.slice((current - 1) * pageSize, current * pageSize), total, page: current, pageSize, totalPages };
  },

  async getBySlug(slug) {
    await delay(250);
    const found = loadProducts().find((p) => p.slug === slug);
    return found ? withComputed(found) : null;
  },

  async getById(id) {
    await delay(60);
    const found = loadProducts().find((p) => p.id === id);
    return found ? withComputed(found) : null;
  },

  async getByIds(ids) {
    await delay(150);
    const all = loadProducts().map(withComputed);
    return ids.map((id) => all.find((p) => p.id === id)).filter(Boolean);
  },

  // Live suggestions for the header search box.
  async suggest(q, categorySlug) {
    await delay(80);
    if (q.trim().length < 2) return { products: [], categories: [] };
    const { products, categories } = scopedProducts(categorySlug);
    const matched = products.filter((p) => matchesSearch(p, q, categories)).sort(SORTERS.popularity);
    const cats = categories.filter((c) => c.active && c.name.toLowerCase().includes(q.toLowerCase()));
    return {
      products: matched.slice(0, 6).map((p) => ({ id: p.id, slug: p.slug, name: `${p.brand} ${p.name}`, image: p.images[0], price: p.price })),
      categories: cats.slice(0, 3).map((c) => ({ slug: c.slug, name: c.name })),
    };
  },

  // Everything the filter sidebar needs for a category (counts, price range).
  async getFilterOptions(categorySlug, q = '') {
    await delay(100);
    const { products, categories } = scopedProducts(categorySlug);
    const scope = q.trim() ? products.filter((p) => matchesSearch(p, q, categories)) : products;
    const cat = categories.find((c) => c.slug === categorySlug);
    const groupKey = (() => {
      let cur = cat;
      while (cur && !cur.filterGroup) cur = categories.find((c) => c.id === cur.parentId);
      return cur?.filterGroup;
    })();
    const group = getFilterGroup(groupKey);

    const count = (values) => {
      const map = new Map();
      values.forEach((v) => map.set(v, (map.get(v) || 0) + 1));
      return map;
    };
    const toOptions = (map, fixed) => {
      const values = fixed ? fixed : [...map.keys()];
      return values.sort(sortOptionValues).map((value) => ({ value, count: map.get(value) || 0 }));
    };

    const attrs = {};
    group.filters.forEach((f) => {
      const map = count(scope.flatMap((p) => asArray(p.attributes[f.key])));
      attrs[f.key] = toOptions(map, f.fixedOptions ? [...f.fixedOptions] : null);
    });
    const prices = scope.map((p) => p.price);
    return {
      groupKey: groupKey || null,
      filters: group.filters,
      brands: toOptions(count(scope.map((p) => p.brand))),
      attrs,
      price: { min: prices.length ? Math.floor(Math.min(...prices)) : 0, max: prices.length ? Math.ceil(Math.max(...prices)) : 0 },
    };
  },

  async getHomeSections() {
    await delay(350);
    const all = loadProducts().map(withComputed).filter((p) => p.active);
    const inStock = all.filter((p) => p.inStock);
    const take = (list, sorter, n = 10) => [...list].sort(sorter).slice(0, n);
    const inCat = (slug) => scopedProducts(slug).products;
    return {
      deals: take(inStock, SORTERS.discount, 10),
      smartphones: take(inCat('mobile-phones'), SORTERS.popularity, 10),
      laptops: take(inCat('laptops'), SORTERS.rating, 10),
      mens: take(inCat('mens-clothing'), SORTERS.popularity, 10),
      womens: take(inCat('womens-clothing'), SORTERS.popularity, 10),
      bestSellers: take(inStock, SORTERS.popularity, 10),
      recommended: take(inStock.filter((p) => p.featured || p.rating >= 4.4), SORTERS.rating, 10),
      featured: inStock.filter((p) => p.featured).slice(0, 5),
    };
  },

  async getRelated(product, limit = 8) {
    await delay(200);
    const { products } = scopedProducts(null);
    return products
      .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
      .sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
      .slice(0, limit);
  },

  async getReviews(product) {
    await delay(150);
    return makeReviews(product);
  },
};

// Real Supabase backend unless VITE_USE_MOCK=true (see INTEGRATION_GUIDE.md).
export const productService = env.useMock ? mockProductService : liveProductService;
