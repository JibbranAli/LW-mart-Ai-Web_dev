import { env } from '../config/env';
import { adminService as liveAdminService } from './supabase/adminService';
import { storageService } from './storageService';
import { loadProducts, saveProducts, withComputed } from './productService';
import { readSettings, writeSettings } from './settingsStore';
import { usersSeed } from '../mockData/users';
import { ordersSeed } from '../mockData/orders';
import { categoriesSeed } from '../mockData/categories';
import { getFilterGroup } from '../config/filterConfig';
import { delay } from '../utils/delay';
import { discountPercent, slugify, uid } from '../utils/format';

const loadUsers = () => storageService.collection('users', usersSeed);
const loadOrders = () => storageService.collection('orders', ordersSeed);
const loadCategories = () => storageService.collection('categories', categoriesSeed);

const groupOf = (categoryId) => {
  const cats = loadCategories();
  let cur = cats.find((c) => c.id === categoryId);
  while (cur && !cur.filterGroup) cur = cats.find((c) => c.id === cur.parentId);
  return cur?.filterGroup || null;
};

// Cleans form data and re-derives fields (colour/size lists, discount, group) before saving.
const prepareProduct = (data, existingList, existing) => {
  const name = (data.name || '').trim();
  if (!name) throw new Error('Product name is required');
  const slug = slugify(data.slug || name);
  if (!slug) throw new Error('Product slug is required');
  if (existingList.some((p) => p.slug === slug && p.id !== existing?.id)) throw new Error('This slug is already used by another product');
  const mrp = Number(data.mrp);
  const price = Number(data.price);
  if (!(mrp > 0) || !(price > 0)) throw new Error('Enter valid prices');
  if (price > mrp) throw new Error('Selling price cannot be higher than the original price');
  if (!data.categoryId) throw new Error('Select a category');
  if (!data.variants?.length) throw new Error('Add at least one variant');
  if (!data.images?.length) throw new Error('Add at least one product image');

  const group = groupOf(data.categoryId);
  const cfg = getFilterGroup(group);
  const variants = data.variants.map((v, i) => ({
    id: v.id || uid('v'),
    sku: v.sku || `LW-${slug.slice(0, 6).toUpperCase()}-${i + 1}`,
    color: (v.color || '').trim(),
    size: (v.size || '').trim(),
    stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
  }));
  const attributes = { ...(data.attributes || {}) };
  attributes.color = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  attributes[cfg.sizeAttr] = [...new Set(variants.map((v) => v.size).filter(Boolean))];

  return {
    ...(existing || { rating: 0, reviewCount: 0, sold: 0, createdAt: new Date().toISOString(), tags: [] }),
    id: existing?.id || uid('p'),
    slug, name,
    brand: (data.brand || '').trim() || 'Generic',
    categoryId: data.categoryId,
    group,
    description: (data.description || '').trim(),
    mrp, price,
    discount: discountPercent(mrp, price),
    featured: !!data.featured,
    active: !!data.active,
    images: data.images,
    variants,
    attributes,
    specifications: data.specifications || {},
  };
};

const mockAdminService = {
  async getStats() {
    await delay(350);
    const products = loadProducts().map(withComputed);
    const customers = loadUsers().filter((u) => u.role === 'customer');
    const orders = loadOrders();
    return {
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.active).length,
      totalCustomers: customers.length,
      activeCustomers: customers.filter((c) => c.status === 'Active').length,
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.status === 'Pending').length,
      deliveredOrders: orders.filter((o) => o.status === 'Delivered').length,
      outOfStock: products.filter((p) => !p.inStock).length,
      revenue: orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.pricing.total, 0),
      recentOrders: [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6),
    };
  },

  // ---- products ----
  async listProducts({ q = '', categoryId = '', status = '' } = {}) {
    await delay(300);
    const term = q.trim().toLowerCase();
    const cats = loadCategories();
    return loadProducts()
      .map(withComputed)
      .filter((p) => {
        if (term && !`${p.name} ${p.brand} ${p.slug}`.toLowerCase().includes(term)) return false;
        if (categoryId) {
          const cat = cats.find((c) => c.id === p.categoryId);
          if (p.categoryId !== categoryId && cat?.parentId !== categoryId) return false;
        }
        if (status === 'active' && !p.active) return false;
        if (status === 'inactive' && p.active) return false;
        if (status === 'out' && p.inStock) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async getProduct(id) {
    await delay(200);
    const p = loadProducts().find((x) => x.id === id);
    return p ? withComputed(p) : null;
  },

  async createProduct(data) {
    await delay(500);
    const list = loadProducts();
    const product = prepareProduct(data, list);
    saveProducts([product, ...list]);
    return withComputed(product);
  },

  async updateProduct(id, data) {
    await delay(500);
    const list = loadProducts();
    const existing = list.find((p) => p.id === id);
    if (!existing) throw new Error('Product not found');
    const product = prepareProduct(data, list, existing);
    saveProducts(list.map((p) => (p.id === id ? product : p)));
    return withComputed(product);
  },

  async setProductActive(id, active) {
    await delay(200);
    saveProducts(loadProducts().map((p) => (p.id === id ? { ...p, active } : p)));
    return true;
  },

  async deleteProduct(id) {
    await delay(300);
    saveProducts(loadProducts().filter((p) => p.id !== id));
    return true;
  },

  // ---- inventory ----
  async listInventory() {
    await delay(300);
    return loadProducts().map(withComputed);
  },

  async updateVariantStock(productId, variantId, stock) {
    await delay(200);
    const value = Math.floor(Number(stock));
    if (!(value >= 0)) throw new Error('Stock must be zero or more');
    saveProducts(loadProducts().map((p) => (p.id !== productId ? p : { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, stock: value } : v)) })));
    return true;
  },

  // ---- settings ----
  async getSettings() {
    await delay(100);
    return readSettings();
  },

  async saveSettings(values) {
    await delay(400);
    return writeSettings({ ...readSettings(), ...values });
  },

  async resetDemoData() {
    await delay(300);
    storageService.resetAll();
    return true;
  },
};

// Real Supabase backend unless VITE_USE_MOCK=true (see INTEGRATION_GUIDE.md).
export const adminService = env.useMock ? mockAdminService : liveAdminService;
