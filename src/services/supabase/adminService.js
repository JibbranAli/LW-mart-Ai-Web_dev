// Admin portal. Same functions and shapes as ../adminService.js.
import { getSupabase, unwrap, toError } from './client';
import { mapOrder, mapProduct, mapCategory, ORDER_SELECT } from './mappers';
import { fetchSettings, updateSettings } from './settings';
import { getFilterGroup } from '../../config/filterConfig';
import { slugify } from '../../utils/format';

const sb = () => getSupabase();
const BUCKET = 'product-images';

const loadCategories = async () => unwrap(await sb().from('categories').select('*')).map(mapCategory);

const groupOf = (cats, categoryId) => {
  let cur = cats.find((c) => c.id === categoryId);
  let guard = 0;
  while (cur && !cur.filterGroup && guard++ < 20) cur = cats.find((c) => c.id === cur.parentId);
  return cur?.filterGroup || null;
};

const dataUrlToBlob = async (dataUrl) => (await fetch(dataUrl)).blob();

/**
 * Uploads an image (File, Blob or data: URL) to Storage and returns its public https URL.
 * Exported for pages that want to upload as soon as a file is picked.
 */
export const uploadProductImage = async (input) => {
  const blob = typeof input === 'string' ? await dataUrlToBlob(input) : input;
  const type = blob.type || 'image/jpeg';
  const ext = { 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }[type] || 'jpg';
  const path = `products/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb().storage.from(BUCKET).upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false });
  if (error) throw toError(error.statusCode === '403' || /row-level security/i.test(error.message) ? { code: '42501', message: 'permission denied' } : error);
  return sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
};

// Same clean-up as the mock's prepareProduct, then the server validates again.
const toPayload = async (data) => {
  const name = (data.name || '').trim();
  if (!name) throw new Error('Product name is required');
  const slug = slugify(data.slug || name);
  if (!slug) throw new Error('Product slug is required');
  if (!data.variants?.length) throw new Error('Add at least one variant');
  if (!data.images?.length) throw new Error('Add at least one product image');

  const cats = await loadCategories();
  const cfg = getFilterGroup(groupOf(cats, data.categoryId));
  const variants = data.variants.map((v) => ({
    ...(v.id && /^[0-9a-f-]{36}$/i.test(v.id) ? { id: v.id } : {}),
    sku: (v.sku || '').trim(),
    color: (v.color || '').trim(),
    size: (v.size || '').trim(),
    stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
  }));
  const attributes = { ...(data.attributes || {}) };
  attributes.color = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  attributes[cfg.sizeAttr] = [...new Set(variants.map((v) => v.size).filter(Boolean))];
  const images = await Promise.all(data.images.map((src) => (String(src).startsWith('data:') ? uploadProductImage(src) : src)));

  return {
    name, slug,
    brand: (data.brand || '').trim() || 'Generic',
    categoryId: data.categoryId,
    description: (data.description || '').trim(),
    mrp: Number(data.mrp),
    price: Number(data.price),
    featured: !!data.featured,
    active: data.active === undefined ? true : !!data.active,
    images,
    variants,
    attributes,
    specifications: data.specifications || {},
    ...(data.tags ? { tags: data.tags } : {}),
  };
};

const getProduct = async (id) => {
  const row = unwrap(await sb().from('product_catalog').select('*').eq('id', id).maybeSingle());
  return row ? mapProduct(row) : null;
};

export const adminService = {
  async getStats() {
    const [stats, recent] = await Promise.all([
      sb().rpc('admin_dashboard_stats'),
      sb().from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }).limit(6),
    ]);
    const s = unwrap(stats);
    return { ...s, revenue: Number(s.revenue) || 0, recentOrders: unwrap(recent).map(mapOrder) };
  },

  // ---- products ----
  async listProducts({ q = '', categoryId = '', status = '' } = {}) {
    let query = sb().from('product_catalog').select('*').order('created_at', { ascending: false });
    if (categoryId) {
      const cats = await loadCategories();
      query = query.in('category_id', [categoryId, ...cats.filter((c) => c.parentId === categoryId).map((c) => c.id)]);
    }
    if (status === 'active') query = query.eq('active', true);
    if (status === 'inactive') query = query.eq('active', false);
    if (status === 'out') query = query.eq('in_stock', false);
    const term = q.trim().toLowerCase();
    const rows = unwrap(await query).map(mapProduct);
    return term ? rows.filter((p) => `${p.name} ${p.brand} ${p.slug}`.toLowerCase().includes(term)) : rows;
  },

  getProduct,

  async createProduct(data) {
    const id = unwrap(await sb().rpc('admin_save_product', { p_product_id: null, p_data: await toPayload(data) }));
    return getProduct(id);
  },

  async updateProduct(id, data) {
    unwrap(await sb().rpc('admin_save_product', { p_product_id: id, p_data: await toPayload(data) }));
    return getProduct(id);
  },

  async setProductActive(id, active) {
    unwrap(await sb().from('products').update({ active }).eq('id', id).select('id').single());
    return true;
  },

  // Past orders keep their own copy of the product details, so deleting is safe.
  async deleteProduct(id) {
    unwrap(await sb().from('products').delete().eq('id', id));
    return true;
  },

  // ---- inventory ----
  async listInventory() {
    return unwrap(await sb().from('product_catalog').select('*').order('name')).map(mapProduct);
  },

  async updateVariantStock(productId, variantId, stock) {
    const value = Math.floor(Number(stock));
    if (!(value >= 0)) throw new Error('Stock must be zero or more');
    unwrap(await sb().from('product_variants').update({ stock: value }).eq('id', variantId).eq('product_id', productId).select('id').single());
    return true;
  },

  // ---- settings ----
  async getSettings() {
    return fetchSettings();
  },

  async saveSettings(values) {
    return updateSettings(values);
  },

  async resetDemoData() {
    throw new Error('Reset demo data only works in mock mode. Live data is never wiped from the browser.');
  },

  uploadProductImage,
};
