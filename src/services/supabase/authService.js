// Real authentication with Supabase Auth. Same functions and return shapes as ../authService.js.
import { getSupabase, unwrap, toError } from './client';
import { mapProfile } from './mappers';

const sb = () => getSupabase();

const loadProfile = async (userId) =>
  mapProfile(unwrap(await sb().from('profiles').select('*').eq('id', userId).single()));

const touch = (userId) =>
  sb().from('profiles').update({ last_active_at: new Date().toISOString() }).eq('id', userId).then(() => {});

// Applies the same role/status rules as the mock, then returns the public user.
const finishSignIn = async (userId, requiredRole) => {
  const user = await loadProfile(userId);
  let problem = '';
  if (user.status === 'Suspended') problem = 'This account has been suspended. Contact support.';
  else if (requiredRole === 'admin' && user.role !== 'admin') problem = 'This account does not have admin access';
  else if (!requiredRole && user.role === 'admin') problem = 'Admin accounts must sign in from the admin portal';
  if (problem) {
    await sb().auth.signOut();
    throw new Error(problem);
  }
  touch(userId);
  return user;
};

const signIn = async ({ email, password }) => {
  const { data, error } = await sb().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) {
    if (/invalid login credentials/i.test(error.message)) throw new Error('Incorrect email or password');
    if (/email not confirmed/i.test(error.message)) throw new Error('Please confirm your email address first. Check your inbox for the link.');
    throw toError(error);
  }
  return data.user.id;
};

const siteUrl = (path) => `${window.location.origin}${path}`;

export const authService = {
  async getSession() {
    const { data } = await sb().auth.getSession();
    const id = data.session?.user?.id;
    if (!id) return null;
    try {
      const user = await loadProfile(id);
      if (user.status === 'Suspended') {
        await sb().auth.signOut();
        return null;
      }
      touch(id);
      return user;
    } catch {
      return null;
    }
  },

  async login(credentials) {
    return finishSignIn(await signIn(credentials), null);
  },

  async adminLogin(credentials) {
    return finishSignIn(await signIn(credentials), 'admin');
  },

  /**
   * Creates a customer account. Resolves with the user when the project does not require
   * email confirmation. Otherwise throws an Error with code 'EMAIL_CONFIRMATION_REQUIRED'.
   */
  async register({ name, email, phone, password }) {
    const { data, error } = await sb().auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim(), phone: (phone || '').trim() }, emailRedirectTo: siteUrl('/login') },
    });
    if (error) {
      if (/already registered|already exists/i.test(error.message)) throw new Error('An account with this email already exists');
      throw toError(error);
    }
    // Supabase returns a user with no identities when the email is already registered (anti-enumeration).
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('An account with this email already exists');
    }
    if (!data.session) {
      const err = new Error('Account created. Check your email to confirm your address, then sign in.');
      err.code = 'EMAIL_CONFIRMATION_REQUIRED';
      throw err;
    }
    return finishSignIn(data.user.id, null);
  },

  // Redirects the browser to Google. Resolves with null; the user returns signed in to `redirectPath`.
  async loginWithGoogle(redirectPath = '/account') {
    const { error } = await sb().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: siteUrl(redirectPath) } });
    if (error) throw toError(error);
    return null;
  },

  // Always reports success so the form cannot reveal which emails are registered.
  async forgotPassword(email) {
    await sb().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: siteUrl('/reset-password') });
    return { sent: true };
  },

  // Used by a /reset-password page after the user follows the email link.
  async resetPassword(newPassword) {
    unwrap(await sb().auth.updateUser({ password: newPassword }));
    return true;
  },

  async logout() {
    await sb().auth.signOut();
    return true;
  },

  // Email changes send a confirmation link; profiles.email updates once the user confirms.
  async updateProfile(userId, { name, phone, email }) {
    unwrap(await sb().from('profiles').update({ name: name.trim(), phone: (phone || '').trim() }).eq('id', userId).select('id').single());
    const { data } = await sb().auth.getUser();
    const nextEmail = (email || '').trim().toLowerCase();
    if (nextEmail && data.user && nextEmail !== data.user.email) {
      const { error } = await sb().auth.updateUser({ email: nextEmail }, { emailRedirectTo: siteUrl('/account') });
      if (error) throw toError(error);
    }
    return loadProfile(userId);
  },

  async updatePreferences(userId, prefs) {
    const current = await loadProfile(userId);
    unwrap(await sb().from('profiles').update({ prefs: { ...current.prefs, ...prefs } }).eq('id', userId).select('id').single());
    return loadProfile(userId);
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    const { data } = await sb().auth.getUser();
    const email = data.user?.email;
    if (!email) throw new Error('Please sign in again');
    const check = await sb().auth.signInWithPassword({ email, password: currentPassword });
    if (check.error) throw new Error('Current password is incorrect');
    unwrap(await sb().auth.updateUser({ password: newPassword }));
    return true;
  },

  // Extra (not in the mock): notifies on sign-in / sign-out / token refresh, e.g. after the Google redirect.
  onAuthChange(callback) {
    const { data } = sb().auth.onAuthStateChange((event) => callback(event));
    return () => data.subscription.unsubscribe();
  },
};

export const toPublicUser = (user) => user;
