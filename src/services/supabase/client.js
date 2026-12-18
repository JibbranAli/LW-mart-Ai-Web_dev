// Supabase client and shared helpers for the real-backend services.
// Owner: backend (Claude Code). See BACKEND_CONTRACT.md.
import { createClient } from '@supabase/supabase-js';
import { env } from '../../config/env';

let client = null;

// Created on first use so the mock build never needs Supabase settings.
export const getSupabase = () => {
  if (!client) {
    if (!env.supabaseUrl || !env.supabaseAnonKey) {
      throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    }
    client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
};

// Postgres / PostgREST error codes that need a friendlier message than the raw one.
const FRIENDLY = {
  23503: 'This item is still used elsewhere and cannot be removed.',
  42501: 'You do not have permission to do this.',
  PGRST301: 'Your session has expired. Please sign in again.',
  PGRST116: 'This item was not found, or you do not have permission to change it.',
};

// Converts a Supabase error into an Error with a message the UI can show as-is.
// Messages raised by our own SQL functions are already written for customers and pass through.
export const toError = (error) => {
  if (!error) return null;
  if (error instanceof Error && !('code' in error)) return error;
  const code = String(error.code || '');
  let message = error.message || 'Something went wrong. Please try again.';
  if (code === '42501' && /row-level security|permission denied/i.test(message)) message = FRIENDLY[42501];
  else if (FRIENDLY[code] && code !== '42501') message = FRIENDLY[code];
  else if (/Failed to fetch|NetworkError|fetch failed/i.test(message)) message = 'Could not reach the server. Check your internet connection.';
  const err = new Error(message);
  err.code = code;
  err.details = error.details;
  return err;
};

// Unwraps a { data, error } response: returns data or throws a friendly Error.
export const unwrap = ({ data, error }) => {
  if (error) throw toError(error);
  return data;
};

// Id of the signed-in user, or null.
export const currentUserId = async () => {
  const { data } = await getSupabase().auth.getSession();
  return data.session?.user?.id || null;
};

// Escapes a value for use inside a PostgREST or()/ilike filter.
export const filterValue = (text) => `"${String(text).replace(/["\\]/g, (c) => `\\${c}`)}"`;
