// Cart and wishlist. Same functions and shapes as ../cartService.js.
// Guests: kept in localStorage (as in the mock). Signed-in customers: rows in cart_items / wishlist_items,
// so the cart follows them across devices. Call mergeGuestCart() right after sign-in.
import { getSupabase, unwrap, currentUserId } from './client';
import { cachedSettings, fetchSettings } from './settings';
import { productService } from './productService';
import { storageService } from '../storageService';
import { calcTotals } from '../../utils/pricing';
import { siteConfig } from '../../config/siteConfig';

const sb = () => getSupabase();

const localCart = () => storageService.get('cart', []);
const saveLocalCart = (items) => storageService.set('cart', items);
const localWishlist = () => storageService.get('wishlist', []);
const saveLocalWishlist = (ids) => storageService.set('wishlist', ids);

export const makeCartItem = (product, variant, qty) => ({
  key: `${product.id}:${variant.id}`,
  productId: product.id,
  variantId: variant.id,
  slug: product.slug,
  name: product.name,
  brand: product.brand,
  image: product.images[0],
  color: variant.color,
  size: variant.size,
  price: product.price,
  mrp: product.mrp,
  qty,
  maxStock: variant.stock,
});

const CART_SELECT = 'qty, added_at, product_id, variant_id, products(id, slug, name, brand, images, price, mrp, active), product_variants(id, color, size, stock)';

const serverCart = async (userId) => {
  const rows = unwrap(await sb().from('cart_items').select(CART_SELECT).eq('user_id', userId).order('added_at'));
  return rows
    .filter((r) => r.products && r.product_variants)
    .map((r) => ({ ...makeCartItem({ ...r.products, price: Number(r.products.price), mrp: Number(r.products.mrp) }, r.product_variants, r.qty) }));
};

const checkQty = (qty, stock, already = 0) => {
  if (stock <= 0) throw new Error('This option is out of stock');
  if (qty > stock) throw new Error(`Only ${stock} unit(s) available${already ? `. You already have ${already} in your cart` : ''}`);
  if (qty > siteConfig.maxQtyPerOrder) throw new Error(`You can order at most ${siteConfig.maxQtyPerOrder} units of an item`);
};

export const cartService = {
  async getCart() {
    fetchSettings().catch(() => {}); // refresh delivery rules for the next getRules() call
    const userId = await currentUserId();
    return userId ? serverCart(userId) : localCart();
  },

  // Synchronous: returns the cached store settings (refreshed by getCart / refresh).
  getRules() {
    const s = cachedSettings();
    return { deliveryCharge: s.deliveryCharge, freeDeliveryAbove: s.freeDeliveryAbove };
  },

  calculate(items, rules) {
    return calcTotals(items, rules);
  },

  async addItem(product, variantId, qty = 1) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) throw new Error('Please select a valid option');
    const userId = await currentUserId();
    if (!userId) {
      const items = localCart();
      const existing = items.find((i) => i.productId === product.id && i.variantId === variantId);
      const newQty = (existing?.qty || 0) + qty;
      checkQty(newQty, variant.stock, existing?.qty);
      return saveLocalCart(existing ? items.map((i) => (i === existing ? { ...i, qty: newQty, maxStock: variant.stock } : i)) : [...items, makeCartItem(product, variant, qty)]);
    }
    const existing = unwrap(await sb().from('cart_items').select('qty').eq('user_id', userId).eq('variant_id', variantId).maybeSingle());
    const newQty = (existing?.qty || 0) + qty;
    checkQty(newQty, variant.stock, existing?.qty);
    unwrap(await sb().from('cart_items').upsert({ user_id: userId, variant_id: variantId, product_id: product.id, qty: newQty }, { onConflict: 'user_id,variant_id' }));
    return serverCart(userId);
  },

  async updateQuantity(key, qty) {
    const userId = await currentUserId();
    const items = userId ? await serverCart(userId) : localCart();
    const item = items.find((i) => i.key === key);
    if (!item) return items;
    if (qty < 1) throw new Error('Quantity must be at least 1');
    if (qty > item.maxStock) throw new Error(`Only ${item.maxStock} unit(s) available`);
    if (qty > siteConfig.maxQtyPerOrder) throw new Error(`You can order at most ${siteConfig.maxQtyPerOrder} units of an item`);
    if (!userId) return saveLocalCart(items.map((i) => (i.key === key ? { ...i, qty } : i)));
    unwrap(await sb().from('cart_items').update({ qty }).eq('user_id', userId).eq('variant_id', item.variantId));
    return serverCart(userId);
  },

  async removeItem(key) {
    const userId = await currentUserId();
    if (!userId) return saveLocalCart(localCart().filter((i) => i.key !== key));
    const variantId = key.split(':')[1];
    unwrap(await sb().from('cart_items').delete().eq('user_id', userId).eq('variant_id', variantId));
    return serverCart(userId);
  },

  async clear() {
    const userId = await currentUserId();
    if (userId) unwrap(await sb().from('cart_items').delete().eq('user_id', userId));
    saveLocalCart([]);
    return [];
  },

  /** Re-checks price and stock against the catalogue. Returns the corrected cart and notices. */
  async refresh() {
    await fetchSettings().catch(() => {});
    const userId = await currentUserId();
    const items = userId ? await serverCart(userId) : localCart();
    const products = await productService.getByIds([...new Set(items.map((i) => i.productId))]);
    const notices = [];
    const next = [];
    const removeIds = [];
    items.forEach((item) => {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant) {
        notices.push(`${item.name} is no longer available and was removed.`);
        removeIds.push(item.variantId);
        return;
      }
      if (variant.stock <= 0) {
        notices.push(`${item.name} is now out of stock and was removed.`);
        removeIds.push(item.variantId);
        return;
      }
      let qty = item.qty;
      if (qty > variant.stock) {
        qty = variant.stock;
        notices.push(`${item.name}: quantity reduced to ${qty} (stock limit).`);
      }
      if (product.price !== item.price) notices.push(`${item.name}: price updated to the latest price.`);
      next.push({ ...item, qty, price: product.price, mrp: product.mrp, maxStock: variant.stock, image: product.images[0], name: product.name });
    });
    if (userId) {
      if (removeIds.length) unwrap(await sb().from('cart_items').delete().eq('user_id', userId).in('variant_id', removeIds));
      const changed = next.filter((n) => items.find((i) => i.key === n.key)?.qty !== n.qty);
      await Promise.all(changed.map((n) => sb().from('cart_items').update({ qty: n.qty }).eq('user_id', userId).eq('variant_id', n.variantId)));
    } else {
      saveLocalCart(next);
    }
    return { items: next, notices };
  },

  /**
   * Extra (not in the mock). Call once after a customer signs in: moves the guest cart and
   * wishlist from localStorage into their account (quantities add up, capped by stock and the per-item limit).
   * Returns the merged cart.
   */
  async mergeGuestCart() {
    const userId = await currentUserId();
    if (!userId) return localCart();
    const guest = localCart();
    if (guest.length) {
      const mine = await serverCart(userId);
      const rows = guest.map((g) => {
        const have = mine.find((m) => m.variantId === g.variantId)?.qty || 0;
        const qty = Math.max(1, Math.min(have + g.qty, g.maxStock || siteConfig.maxQtyPerOrder, siteConfig.maxQtyPerOrder));
        return { user_id: userId, variant_id: g.variantId, product_id: g.productId, qty };
      });
      const { error } = await sb().from('cart_items').upsert(rows, { onConflict: 'user_id,variant_id' });
      if (!error) saveLocalCart([]);
    }
    const ids = localWishlist();
    if (ids.length) {
      const { error } = await sb().from('wishlist_items').upsert(ids.map((product_id) => ({ user_id: userId, product_id })), { onConflict: 'user_id,product_id', ignoreDuplicates: true });
      if (!error) saveLocalWishlist([]);
    }
    return serverCart(userId);
  },

  // ---- wishlist (returns product ids, newest first) ----
  async getWishlist() {
    const userId = await currentUserId();
    if (!userId) return localWishlist();
    const rows = unwrap(await sb().from('wishlist_items').select('product_id').eq('user_id', userId).order('created_at', { ascending: false }));
    return rows.map((r) => r.product_id);
  },

  async toggleWishlist(productId) {
    const userId = await currentUserId();
    if (!userId) {
      const ids = localWishlist();
      return saveLocalWishlist(ids.includes(productId) ? ids.filter((id) => id !== productId) : [productId, ...ids]);
    }
    const ids = await this.getWishlist();
    if (ids.includes(productId)) unwrap(await sb().from('wishlist_items').delete().eq('user_id', userId).eq('product_id', productId));
    else unwrap(await sb().from('wishlist_items').insert({ user_id: userId, product_id: productId }));
    return this.getWishlist();
  },

  async getWishlistProducts() {
    return productService.getByIds(await this.getWishlist());
  },
};
