// Thin wrapper over localStorage. The mock "database" lives here.
// In Phase 2 the other services stop using this file and call Supabase instead.

const PREFIX = 'lwmart:v1:';

const safeParse = (raw, fallback) => {
  try {
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const storageService = {
  get(key, fallback = null) {
    return safeParse(localStorage.getItem(PREFIX + key), fallback);
  },

  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      throw new Error('Browser storage is full. Remove some images or clear site data and try again.');
    }
    return value;
  },

  remove(key) {
    localStorage.removeItem(PREFIX + key);
  },

  // Returns a stored collection. On first use it is filled with the seed data.
  collection(name, seed = []) {
    const existing = localStorage.getItem(PREFIX + name);
    if (existing === null) {
      this.set(name, seed);
      return structuredClone(seed);
    }
    return safeParse(existing, []);
  },

  saveCollection(name, items) {
    return this.set(name, items);
  },

  // Clears every key owned by LW Mart (used by Settings > Reset demo data).
  resetAll() {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  },
};
