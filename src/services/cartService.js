import { env } from '../config/env';
import { cartService as liveCartService } from './supabase/cartService';
import { storageService } from './storageService';
import { productService, loadProducts, withComputed } from './productService';
import { readSettings } from './settingsStore';
import { delay } from '../utils/delay';
import { calcTotals } from '../utils/pricing';
import { siteConfig } from '../config/siteConfig';

// Cart and wishlist are persisted in localStorage. With Supabase they become
// rows in `cart_items` / `wishlist_items` keyed by the signed-in user.

const readCart = () => storageService.get('cart', []);
const writeCart = (items) => storageService.set('cart', items);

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

const mockCartService = {
  async getCart() {
    await delay(40);
    return readCart();
  },

  getRules() {
    const s = readSettings();
    return { deliveryCharge: s.deliveryCharge, freeDeliveryAbove: s.freeDeliveryAbove };
  },

  calculate(items, rules) {
    return calcTotals(items, rules);
  },

  /** Adds (or increases) a line. Rejects when stock would be exceeded. */
  async addItem(product, variantId, qty = 1) {
    await delay(150);
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) throw new Error('Please select a valid option');
    if (variant.stock <= 0) throw new Error('This option is out of stock');
    const items = readCart();
    const existing = items.find((i) => i.productId === product.id && i.variantId === variantId);
    const newQty = (existing?.qty || 0) + qty;
    if (newQty > variant.stock) {
      throw new Error(`Only ${variant.stock} unit(s) available${existing ? `. You already have ${existing.qty} in your cart` : ''}`);
    }
    if (newQty > siteConfig.maxQtyPerOrder) throw new Error(`You can order at most ${siteConfig.maxQtyPerOrder} units of an item`);
    const next = existing
      ? items.map((i) => (i === existing ? { ...i, qty: newQty, maxStock: variant.stock } : i))
      : [...items, makeCartItem(product, variant, qty)];
    return writeCart(next);
  },

  async updateQuantity(key, qty) {
    await delay(60);
    const items = readCart();
    const item = items.find((i) => i.key === key);
    if (!item) return items;
    if (qty < 1) throw new Error('Quantity must be at least 1');
    if (qty > item.maxStock) throw new Error(`Only ${item.maxStock} unit(s) available`);
    if (qty > siteConfig.maxQtyPerOrder) throw new Error(`You can order at most ${siteConfig.maxQtyPerOrder} units of an item`);
    return writeCart(items.map((i) => (i.key === key ? { ...i, qty } : i)));
  },

  async removeItem(key) {
    await delay(60);
    return writeCart(readCart().filter((i) => i.key !== key));
  },

  async clear() {
    writeCart([]);
    return [];
  },

  /** Re-checks price and stock against the catalogue. Returns the corrected cart and notices. */
  async refresh() {
    await delay(100);
    const products = loadProducts().map(withComputed);
    const notices = [];
    const next = [];
    readCart().forEach((item) => {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !product.active || !variant) {
        notices.push(`${item.name} is no longer available and was removed.`);
        return;
      }
      if (variant.stock <= 0) {
        notices.push(`${item.name} is now out of stock and was removed.`);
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
    writeCart(next);
    return { items: next, notices };
  },

  // ---- wishlist ----
  async getWishlist() {
    await delay(40);
    return storageService.get('wishlist', []);
  },

  async toggleWishlist(productId) {
    await delay(40);
    const ids = storageService.get('wishlist', []);
    const next = ids.includes(productId) ? ids.filter((id) => id !== productId) : [productId, ...ids];
    return storageService.set('wishlist', next);
  },

  async getWishlistProducts() {
    const ids = storageService.get('wishlist', []);
    return productService.getByIds(ids);
  },
};

// Real Supabase backend unless VITE_USE_MOCK=true (see INTEGRATION_GUIDE.md).
export const cartService = env.useMock ? mockCartService : liveCartService;
