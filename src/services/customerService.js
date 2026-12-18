import { env } from '../config/env';
import { customerService as liveCustomerService } from './supabase/customerService';
import { addressesSeed } from '../mockData/users';
import { storageService } from './storageService';
import { toPublicUser } from './authService';
import { usersSeed } from '../mockData/users';
import { ordersSeed } from '../mockData/orders';
import { delay } from '../utils/delay';
import { uid } from '../utils/format';

const loadAddresses = () => storageService.collection('addresses', addressesSeed);
const saveAddresses = (list) => storageService.saveCollection('addresses', list);
const loadUsers = () => storageService.collection('users', usersSeed);
const loadOrders = () => storageService.collection('orders', ordersSeed);

const withStats = (user, orders) => {
  const mine = orders.filter((o) => o.userId === user.id);
  const valid = mine.filter((o) => o.status !== 'Cancelled');
  return { ...toPublicUser(user), totalOrders: mine.length, totalSpent: valid.reduce((s, o) => s + o.pricing.total, 0) };
};

const mockCustomerService = {
  // ---- saved addresses (customer side) ----
  async getAddresses(userId) {
    await delay(200);
    return loadAddresses().filter((a) => a.userId === userId).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  },

  async saveAddress(userId, data) {
    await delay(300);
    let list = loadAddresses();
    const mine = list.filter((a) => a.userId === userId);
    const makeDefault = data.isDefault || mine.length === 0;
    if (makeDefault) list = list.map((a) => (a.userId === userId ? { ...a, isDefault: false } : a));
    const address = { ...data, isDefault: makeDefault, userId, id: data.id || uid('a') };
    list = data.id ? list.map((a) => (a.id === data.id ? address : a)) : [...list, address];
    saveAddresses(list);
    return address;
  },

  async removeAddress(userId, id) {
    await delay(250);
    let list = loadAddresses().filter((a) => !(a.id === id && a.userId === userId));
    const mine = list.filter((a) => a.userId === userId);
    if (mine.length && !mine.some((a) => a.isDefault)) {
      list = list.map((a) => (a.id === mine[0].id ? { ...a, isDefault: true } : a));
    }
    saveAddresses(list);
    return true;
  },

  async setDefaultAddress(userId, id) {
    await delay(200);
    saveAddresses(loadAddresses().map((a) => (a.userId === userId ? { ...a, isDefault: a.id === id } : a)));
    return true;
  },

  // ---- admin ----
  async listCustomers() {
    await delay(300);
    const orders = loadOrders();
    return loadUsers().filter((u) => u.role === 'customer').map((u) => withStats(u, orders));
  },

  async getCustomer(id) {
    await delay(250);
    const user = loadUsers().find((u) => u.id === id && u.role === 'customer');
    if (!user) return null;
    const orders = loadOrders();
    return {
      ...withStats(user, orders),
      orders: orders.filter((o) => o.userId === id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      addresses: loadAddresses().filter((a) => a.userId === id),
    };
  },

  async setStatus(id, status) {
    await delay(300);
    const next = loadUsers().map((u) => (u.id === id && u.role === 'customer' ? { ...u, status } : u));
    storageService.saveCollection('users', next);
    return true;
  },
};

// Real Supabase backend unless VITE_USE_MOCK=true (see INTEGRATION_GUIDE.md).
export const customerService = env.useMock ? mockCustomerService : liveCustomerService;
