// Orders. Same functions and shapes as ../orderService.js.
// Placing, cancelling and status changes run in the database (validated, atomic, stock-safe).
import { getSupabase, unwrap, filterValue } from './client';
import { mapOrder, ORDER_SELECT } from './mappers';
import { ORDER_STATUSES } from '../../config/siteConfig';

const sb = () => getSupabase();

const fetchOrder = async (id) => {
  const row = unwrap(await sb().from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle());
  return row ? mapOrder(row) : null;
};

export const orderService = {
  /**
   * Prices, totals, stock and COD rules are decided by the server; only variantId and qty are sent.
   * `userId` and `customer` are accepted for compatibility but the signed-in account is always used.
   * @param {{items:{variantId:string, qty:number}[], address:object, paymentMethod:string}} payload
   */
  async placeOrder({ address, items, paymentMethod }) {
    if (!items?.length) throw new Error('Your cart is empty');
    const id = unwrap(
      await sb().rpc('place_order', {
        p_items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        p_address: {
          name: address.name, phone: address.phone, line1: address.line1, line2: address.line2 || '',
          city: address.city, state: address.state, pincode: address.pincode,
        },
        p_payment_method: paymentMethod,
      }),
    );
    return fetchOrder(id);
  },

  async getMyOrders(userId) {
    const rows = unwrap(await sb().from('orders').select(ORDER_SELECT).eq('user_id', userId).order('created_at', { ascending: false }));
    return rows.map(mapOrder);
  },

  // RLS already limits customers to their own orders; userId is an extra check.
  async getById(id, userId) {
    const order = await fetchOrder(id);
    if (!order || (userId && order.userId !== userId)) return null;
    return order;
  },

  async cancel(id) {
    unwrap(await sb().rpc('cancel_my_order', { p_order_id: id }));
    return fetchOrder(id);
  },

  // ---- admin ----
  async listAll({ q = '', status = '' } = {}) {
    let query = sb().from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }).limit(500);
    if (status) query = query.eq('status', status);
    const term = q.trim();
    if (term) {
      const like = filterValue(`%${term}%`);
      query = query.or(`id.ilike.${like},customer_name.ilike.${like},customer_email.ilike.${like}`);
    }
    return unwrap(await query).map(mapOrder);
  },

  async updateStatus(id, status) {
    if (!ORDER_STATUSES.includes(status)) throw new Error('Unknown order status');
    unwrap(await sb().rpc('admin_update_order_status', { p_order_id: id, p_status: status }));
    return fetchOrder(id);
  },
};
