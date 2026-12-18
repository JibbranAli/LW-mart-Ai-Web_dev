import { create } from 'zustand';

let nextId = 1;

export const useUIStore = create((set, get) => ({
  toasts: [],
  menuOpen: false,

  // type: 'success' | 'error' | 'info'
  toast: (message, type = 'success') => {
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
    setTimeout(() => get().dismissToast(id), 3800);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setMenuOpen: (menuOpen) => set({ menuOpen }),
}));

export const toast = {
  success: (m) => useUIStore.getState().toast(m, 'success'),
  error: (m) => useUIStore.getState().toast(m, 'error'),
  info: (m) => useUIStore.getState().toast(m, 'info'),
};
