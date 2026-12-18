import { env } from '../config/env';
import { authService as liveAuthService } from './supabase/authService';
import { usersSeed } from '../mockData/users';
import { storageService } from './storageService';
import { delay } from '../utils/delay';
import { uid } from '../utils/format';

// Mock authentication. Replace the bodies with supabase.auth.* calls in Phase 2.
// The public shape (what each function resolves with) must stay the same.

const loadUsers = () => storageService.collection('users', usersSeed);
const saveUsers = (list) => storageService.saveCollection('users', list);

// Never return the password to the UI.
export const toPublicUser = ({ password, ...rest }) => rest;

const startSession = (user) => {
  const users = loadUsers().map((u) => (u.id === user.id ? { ...u, lastActiveAt: new Date().toISOString() } : u));
  saveUsers(users);
  storageService.set('session', { userId: user.id });
  return toPublicUser(users.find((u) => u.id === user.id));
};

const checkCredentials = (email, password, requiredRole) => {
  const user = loadUsers().find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || user.password !== password) throw new Error('Incorrect email or password');
  if (requiredRole && user.role !== requiredRole) throw new Error('This account does not have admin access');
  if (!requiredRole && user.role === 'admin') throw new Error('Admin accounts must sign in from the admin portal');
  if (user.status === 'Suspended') throw new Error('This account has been suspended. Contact support.');
  return user;
};

const mockAuthService = {
  async getSession() {
    await delay(60);
    const session = storageService.get('session');
    const user = session && loadUsers().find((u) => u.id === session.userId);
    return user && user.status !== 'Suspended' ? toPublicUser(user) : null;
  },

  async login({ email, password }) {
    await delay(500);
    return startSession(checkCredentials(email, password, null));
  },

  async adminLogin({ email, password }) {
    await delay(500);
    return startSession(checkCredentials(email, password, 'admin'));
  },

  async register({ name, email, phone, password }) {
    await delay(600);
    const users = loadUsers();
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email already exists');
    }
    const now = new Date().toISOString();
    const user = { id: uid('u'), name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), password, role: 'customer', status: 'Active', createdAt: now, lastActiveAt: now, prefs: { orderEmails: true, offers: false } };
    saveUsers([...users, user]);
    return startSession(user);
  },

  // Simulated "Continue with Google". Real OAuth arrives in Phase 2.
  async loginWithGoogle() {
    await delay(700);
    const email = 'google.user@example.com';
    let user = loadUsers().find((u) => u.email === email);
    if (!user) {
      const now = new Date().toISOString();
      user = { id: uid('u'), name: 'Google User', email, phone: '', password: uid('g'), role: 'customer', status: 'Active', createdAt: now, lastActiveAt: now, provider: 'google', prefs: {} };
      saveUsers([...loadUsers(), user]);
    }
    if (user.status === 'Suspended') throw new Error('This account has been suspended. Contact support.');
    return startSession(user);
  },

  async forgotPassword(email) {
    await delay(600);
    // Always succeed so the form cannot be used to discover which emails are registered.
    const exists = loadUsers().some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    return { sent: true, exists };
  },

  async logout() {
    await delay(150);
    storageService.remove('session');
    return true;
  },

  async updateProfile(userId, { name, phone, email }) {
    await delay(400);
    const users = loadUsers();
    if (users.some((u) => u.id !== userId && u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('Another account already uses this email');
    }
    const next = users.map((u) => (u.id === userId ? { ...u, name: name.trim(), phone: phone.trim(), email: email.trim().toLowerCase() } : u));
    saveUsers(next);
    return toPublicUser(next.find((u) => u.id === userId));
  },

  async updatePreferences(userId, prefs) {
    await delay(250);
    const next = loadUsers().map((u) => (u.id === userId ? { ...u, prefs: { ...u.prefs, ...prefs } } : u));
    saveUsers(next);
    return toPublicUser(next.find((u) => u.id === userId));
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    await delay(500);
    const users = loadUsers();
    const user = users.find((u) => u.id === userId);
    if (!user || user.password !== currentPassword) throw new Error('Current password is incorrect');
    saveUsers(users.map((u) => (u.id === userId ? { ...u, password: newPassword } : u)));
    return true;
  },
};

// Real Supabase backend unless VITE_USE_MOCK=true (see INTEGRATION_GUIDE.md).
export const authService = env.useMock ? mockAuthService : liveAuthService;
