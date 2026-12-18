// Simulates network latency so loading states are visible.
// Real Supabase calls will not need this helper.
export const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
