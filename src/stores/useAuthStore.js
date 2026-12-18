import { create } from 'zustand';
import { authService } from '../services/authService';
import { cartService } from '../services/cartService';
import { useCartStore } from './useCartStore';
import { useWishlistStore } from './useWishlistStore';

// After sign-in/out: move the guest cart into the account (live backend only) and reload cart + wishlist.
const syncShopData = async (signedIn) => {
  try {
    if (signedIn && cartService.mergeGuestCart) await cartService.mergeGuestCart();
    await Promise.all([useCartStore.getState().init(), useWishlistStore.getState().init()]);
  } catch {
    /* cart sync must never block sign-in */
  }
};

export const useAuthStore = create((set) => ({
  user: null,
  initialized: false,
  loading: false,

  init: async () => {
    const user = await authService.getSession();
    set({ user, initialized: true });
  },

  // Each action either resolves with the user or throws an Error with a readable message.
  login: async (credentials) => {
    set({ loading: true });
    try {
      const user = await authService.login(credentials);
      set({ user });
      if (user) await syncShopData(true);
      return user;
    } finally {
      set({ loading: false });
    }
  },

  adminLogin: async (credentials) => {
    set({ loading: true });
    try {
      const user = await authService.adminLogin(credentials);
      set({ user });
      if (user) await syncShopData(true);
      return user;
    } finally {
      set({ loading: false });
    }
  },

  register: async (data) => {
    set({ loading: true });
    try {
      const user = await authService.register(data);
      set({ user });
      if (user) await syncShopData(true);
      return user;
    } finally {
      set({ loading: false });
    }
  },

  loginWithGoogle: async () => {
    set({ loading: true });
    try {
      const user = await authService.loginWithGoogle();
      set({ user });
      if (user) await syncShopData(true);
      return user;
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    await authService.logout();
    set({ user: null });
    await syncShopData(false);
  },

  setUser: (user) => set({ user }),
}));
