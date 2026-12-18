// Store settings with a synchronous cache.
// cartService.getRules() is synchronous in the frontend, so the latest settings are kept in memory
// (and in localStorage for the first paint) and refreshed from the database in the background.
import { getSupabase, unwrap } from './client';
import { mapSettings, settingsToRow } from './mappers';
import { siteConfig } from '../../config/siteConfig';

const CACHE_KEY = 'lwmart:v1:settings-cache';

const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || null;
  } catch {
    return null;
  }
};

let cached = { ...siteConfig.defaultSettings, ...(readCache() || {}) };

const remember = (settings) => {
  cached = settings;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
  } catch {
    /* storage full: memory cache is enough */
  }
  return settings;
};

export const cachedSettings = () => cached;

export const fetchSettings = async () => {
  const row = unwrap(await getSupabase().from('store_settings').select('*').eq('id', true).single());
  return remember(mapSettings(row));
};

export const updateSettings = async (values) => {
  const row = unwrap(await getSupabase().from('store_settings').update(settingsToRow(values)).eq('id', true).select('*').single());
  return remember(mapSettings(row));
};
