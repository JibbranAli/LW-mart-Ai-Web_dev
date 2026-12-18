import { storageService } from './storageService';
import { siteConfig } from '../config/siteConfig';

// Store-wide settings (delivery charge, low stock limit...). Shared by several services.
export const readSettings = () => ({ ...siteConfig.defaultSettings, ...storageService.get('settings', {}) });
export const writeSettings = (settings) => storageService.set('settings', settings);
