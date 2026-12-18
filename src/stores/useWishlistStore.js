import { create } from 'zustand';
import { cartService } from '../services/cartService';
import { toast } from './useUIStore';

export const useWishlistStore = create((set, get) => ({
  ids: [],

  init: async () => set({ ids: await cartService.getWishlist() }),

  toggle: async (productId) => {
    const had = get().ids.includes(productId);
    set({ ids: await cartService.toggleWishlist(productId) });
    toast.success(had ? 'Removed from wishlist' : 'Saved to your wishlist');
  },
}));
