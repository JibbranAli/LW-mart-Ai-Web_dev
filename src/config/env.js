// Single place that reads environment variables.
// Only public values may live here (VITE_*). Never add secret keys.

// Dashboard copy-paste often adds spaces, quotes or newlines; strip them.
const clean = (value) => String(value ?? '').trim().replace(/^['"]+|['"]+$/g, '').trim();

const supabaseUrl = clean(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '');
const supabaseAnonKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY);
const mockFlag = clean(import.meta.env.VITE_USE_MOCK).toLowerCase();

export const env = {
  // Mock data only when explicitly requested, or when Supabase is not configured at all.
  useMock: ['true', '1', 'yes'].includes(mockFlag) || (!mockFlag && !(supabaseUrl && supabaseAnonKey)),
  supabaseUrl,
  supabaseAnonKey,
};
