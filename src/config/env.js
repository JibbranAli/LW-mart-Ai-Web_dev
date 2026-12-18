// Single place that reads environment variables.
// Only public values may live here (VITE_*). Never add secret keys.
export const env = {
  useMock: import.meta.env.VITE_USE_MOCK !== 'false',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
};
