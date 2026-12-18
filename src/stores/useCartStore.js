import { create } from 'zustand';
import { cartService } from '../services/cartService';
import { toast } from './useUIStore';

export const useCartStore = create((set, get) => ({
  items: [],
  rules: cartService.getRules(),
  buyNowItem: null, // single item used by the "Buy Now" shortcut, never persisted

  init: async () => {
    const items = await cartService.getCart();
    set({ items, rules: cartService.getRules() });
  },

  reloadRules: () => set({ rules: cartService.getRules() }),

  addItem: async (product, variantId, qty = 1) => {
    try {
      const items = await cartService.addItem(product, variantId, qty);
      set({ items });
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    }
  },

  updateQuantity: async (key, qty) => {
    try {
      set({ items: await cartService.updateQuantity(key, qty) });
    } catch (e) {
      toast.error(e.message);
    }
  },

  removeItem: async (key) => set({ items: await cartService.removeItem(key) }),

  clear: async () => set({ items: await cartService.clear(), buyNowItem: null }),

  refresh: async () => {
    const { items, notices } = await cartService.refresh();
    set({ items, rules: cartService.getRules() });
    return notices;
  },

  setBuyNowItem: (buyNowItem) => set({ buyNowItem }),

  // Derived values. Call as useCartStore(selectTotals) or get().totals()
  totals: () => cartService.calculate(get().items, get().rules),
}));

export const selectCount = (s) => s.items.reduce((n, i) => n + i.qty, 0);
