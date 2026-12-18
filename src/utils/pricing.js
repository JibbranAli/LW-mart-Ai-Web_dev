// Shared price maths used by the cart, checkout and seeded orders.
// items: [{ price, mrp, qty }]   rules: { deliveryCharge, freeDeliveryAbove }
export const calcTotals = (items, rules) => {
  const itemCount = items.reduce((n, i) => n + i.qty, 0);
  const mrpTotal = items.reduce((s, i) => s + i.mrp * i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = mrpTotal - subtotal;
  const delivery = items.length === 0 || subtotal >= rules.freeDeliveryAbove ? 0 : rules.deliveryCharge;
  return { itemCount, mrpTotal, discount, subtotal, delivery, total: subtotal + delivery };
};
