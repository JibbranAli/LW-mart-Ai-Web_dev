// Saved addresses and admin customer management. Same functions and shapes as ../customerService.js.
import { getSupabase, unwrap } from './client';
import { addressToRow, mapAddress, mapOrder, mapProfile, ORDER_SELECT } from './mappers';

const sb = () => getSupabase();

const mapSummary = (r) => ({ ...mapProfile(r), totalOrders: r.total_orders, totalSpent: Number(r.total_spent) || 0 });

const myAddresses = async (userId) =>
  unwrap(await sb().from('addresses').select('*').eq('user_id', userId).order('is_default', { ascending: false }).order('created_at')).map(mapAddress);

// Only one default per user is allowed (unique index), so clear the old one first.
const clearDefault = async (userId) => unwrap(await sb().from('addresses').update({ is_default: false }).eq('user_id', userId).eq('is_default', true));

export const customerService = {
  async getAddresses(userId) {
    return myAddresses(userId);
  },

  async saveAddress(userId, data) {
    const mine = await myAddresses(userId);
    const others = mine.filter((a) => a.id !== data.id);
    const makeDefault = !!data.isDefault || others.length === 0 || (data.id && mine.find((a) => a.id === data.id)?.isDefault && !others.some((a) => a.isDefault));
    if (makeDefault) await clearDefault(userId);
    const row = { ...addressToRow(userId, data), is_default: !!makeDefault };
    const saved = data.id
      ? unwrap(await sb().from('addresses').update(row).eq('id', data.id).eq('user_id', userId).select('*').single())
      : unwrap(await sb().from('addresses').insert(row).select('*').single());
    return mapAddress(saved);
  },

  async removeAddress(userId, id) {
    unwrap(await sb().from('addresses').delete().eq('id', id).eq('user_id', userId));
    const rest = await myAddresses(userId);
    if (rest.length && !rest.some((a) => a.isDefault)) {
      unwrap(await sb().from('addresses').update({ is_default: true }).eq('id', rest[0].id));
    }
    return true;
  },

  async setDefaultAddress(userId, id) {
    await clearDefault(userId);
    unwrap(await sb().from('addresses').update({ is_default: true }).eq('id', id).eq('user_id', userId));
    return true;
  },

  // ---- admin ----
  async listCustomers() {
    return unwrap(await sb().from('customer_summaries').select('*').order('created_at', { ascending: false })).map(mapSummary);
  },

  async getCustomer(id) {
    const row = unwrap(await sb().from('customer_summaries').select('*').eq('id', id).maybeSingle());
    if (!row) return null;
    const [orders, addresses] = await Promise.all([
      sb().from('orders').select(ORDER_SELECT).eq('user_id', id).order('created_at', { ascending: false }),
      sb().from('addresses').select('*').eq('user_id', id).order('is_default', { ascending: false }),
    ]);
    return { ...mapSummary(row), orders: unwrap(orders).map(mapOrder), addresses: unwrap(addresses).map(mapAddress) };
  },

  async setStatus(id, status) {
    unwrap(await sb().rpc('admin_set_customer_status', { p_user_id: id, p_status: status }));
    return true;
  },
};
