import { env } from '../config/env';
import { orderService as liveOrderService } from './supabase/orderService';
import { ordersSeed } from '../mockData/orders';
import { storageService } from './storageService';
import { loadProducts, saveProducts } from './productService';
import { readSettings } from './settingsStore';
import { delay } from '../utils/delay';
import { calcTotals } from '../utils/pricing';
import { statusNote } from '../utils/orderUtils';
import { ORDER_STATUSES } from '../config/siteConfig';

const loadOrders = () => storageService.collection('orders', ordersSeed);
const saveOrders = (list) => storageService.saveCollection('orders', list);

const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

// Adds (+) or removes (-) stock for each order line.
const adjustStock = (items, direction) => {
  const products = loadProducts();
  items.forEach((line) => {
    const p = products.find((x) => x.id === line.productId);
    const v = p?.variants.find((x) => x.id === line.variantId);
    if (v) v.stock = Math.max(0, v.stock + direction * line.qty);
    if (p && direction < 0) p.sold = (p.sold || 0) + line.qty;
  });
  saveProducts(products);
};

const nextOrderId = (orders) => {
  const max = orders.reduce((m, o) => Math.max(m, Number(o.id.replace(/\D/g, '')) || 0), 1000);
  return `LW${max + 1}`;
};

const mockOrderService = {
  /**
   * @param {{userId:string, customer:object, address:object, items:object[], paymentMethod:string}} payload
   */
  async placeOrder({ userId, customer, address, items, paymentMethod }) {
    await delay(900);
    if (!items.length) throw new Error('Your cart is empty');
    const settings = readSettings();
    const products = loadProducts();

    // Re-validate against live stock and prices (never trust the client cart).
    const lines = items.map((item) => {
      const p = products.find((x) => x.id === item.productId);
      const v = p?.variants.find((x) => x.id === item.variantId);
      if (!p || !p.active || !v) throw new Error(`${item.name} is no longer available`);
      if (v.stock < item.qty) throw new Error(`${item.name} (${v.color}${v.size ? `, ${v.size}` : ''}) has only ${v.stock} unit(s) left`);
      return { productId: p.id, variantId: v.id, slug: p.slug, name: p.name, brand: p.brand, image: p.images[0], color: v.color, size: v.size, qty: item.qty, price: p.price, mrp: p.mrp };
    });

    const pricing = calcTotals(lines, settings);
    if (paymentMethod === 'Cash on Delivery') {
      if (!settings.codEnabled) throw new Error('Cash on Delivery is currently unavailable');
      if (pricing.total > settings.codLimit) throw new Error(`Cash on Delivery is available up to ₹${settings.codLimit.toLocaleString('en-IN')}`);
    }

    const orders = loadOrders();
    const now = new Date().toISOString();
    const order = {
      id: nextOrderId(orders),
      userId,
      customer: { name: customer.name, email: customer.email, phone: customer.phone },
      items: lines,
      shippingAddress: { name: address.name, phone: address.phone, line1: address.line1, line2: address.line2 || '', city: address.city, state: address.state, pincode: address.pincode },
      pricing,
      paymentMethod,
      paymentStatus: 'Pending',
      status: 'Pending',
      timeline: [{ status: 'Pending', date: now, note: statusNote('Pending') }],
      createdAt: now,
    };
    adjustStock(lines, -1);
    saveOrders([order, ...orders]);
    return order;
  },

  async getMyOrders(userId) {
    await delay(300);
    return loadOrders().filter((o) => o.userId === userId).sort(newestFirst);
  },

  // Pass userId for customers so they can only read their own orders. Admin omits it.
  async getById(id, userId) {
    await delay(250);
    const order = loadOrders().find((o) => o.id === id);
    if (!order || (userId && order.userId !== userId)) return null;
    return order;
  },

  async cancel(id, userId) {
    await delay(400);
    const order = loadOrders().find((o) => o.id === id && o.userId === userId);
    if (!order) throw new Error('Order not found');
    if (!['Pending', 'Confirmed'].includes(order.status)) throw new Error('This order can no longer be cancelled');
    return this.updateStatus(id, 'Cancelled');
  },

  // ---- admin ----
  async listAll({ q = '', status = '' } = {}) {
    await delay(300);
    const term = q.trim().toLowerCase();
    return loadOrders()
      .filter((o) => (!status || o.status === status) && (!term || [o.id, o.customer.name, o.customer.email].join(' ').toLowerCase().includes(term)))
      .sort(newestFirst);
  },

  async updateStatus(id, status) {
    await delay(300);
    if (!ORDER_STATUSES.includes(status)) throw new Error('Unknown order status');
    const orders = loadOrders();
    const order = orders.find((o) => o.id === id);
    if (!order) throw new Error('Order not found');
    if (order.status === status) return order;
    if (order.status === 'Cancelled') throw new Error('A cancelled order cannot be changed');
    if (order.status === 'Delivered' && status !== 'Delivered') throw new Error('A delivered order cannot be changed');
    if (status === 'Cancelled') adjustStock(order.items, +1);
    const updated = {
      ...order,
      status,
      paymentStatus: status === 'Delivered' ? 'Paid' : status === 'Cancelled' ? 'Cancelled' : order.paymentStatus,
      timeline: [...order.timeline, { status, date: new Date().toISOString(), note: statusNote(status) }],
    };
    saveOrders(orders.map((o) => (o.id === id ? updated : o)));
    return updated;
  },
};

// Real Supabase backend unless VITE_USE_MOCK=true (see INTEGRATION_GUIDE.md).
export const orderService = env.useMock ? mockOrderService : liveOrderService;
