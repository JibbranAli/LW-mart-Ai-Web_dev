import { productsSeed } from './products';
import { usersSeed, addressesSeed } from './users';
import { daysAgoISO } from '../utils/format';
import { calcTotals } from '../utils/pricing';
import { buildTimeline } from '../utils/orderUtils';
import { siteConfig } from '../config/siteConfig';

// [orderNumber, userId, daysAgo, status, [[productIndex, variantIndex, qty], ...]]
const spec = [
  [1001, 'u-001', 95, 'Delivered', [[2, 0, 1]]],
  [1002, 'u-001', 41, 'Delivered', [[22, 1, 2], [18, 2, 1]]],
  [1003, 'u-001', 9, 'Shipped', [[0, 1, 1]]],
  [1004, 'u-001', 3, 'Processing', [[25, 0, 1], [30, 2, 1]]],
  [1005, 'u-001', 20, 'Cancelled', [[14, 0, 1]]],
  [1006, 'u-002', 60, 'Delivered', [[1, 0, 1]]],
  [1007, 'u-002', 12, 'Delivered', [[36, 1, 1], [38, 0, 2]]],
  [1008, 'u-003', 33, 'Delivered', [[12, 0, 1]]],
  [1009, 'u-003', 2, 'Pending', [[19, 1, 1]]],
  [1010, 'u-004', 48, 'Delivered', [[15, 1, 1], [9, 0, 1]]],
  [1011, 'u-004', 6, 'Confirmed', [[34, 1, 1]]],
  [1012, 'u-005', 80, 'Delivered', [[4, 0, 1]]],
  [1013, 'u-005', 15, 'Shipped', [[21, 2, 3]]],
  [1014, 'u-006', 27, 'Delivered', [[39, 2, 1], [41, 1, 2]]],
  [1015, 'u-006', 1, 'Pending', [[13, 0, 1]]],
  [1016, 'u-007', 58, 'Cancelled', [[3, 0, 1]]],
  [1017, 'u-008', 18, 'Delivered', [[10, 0, 1]]],
  [1018, 'u-008', 4, 'Processing', [[35, 0, 2], [40, 1, 1]]],
  [1019, 'u-009', 22, 'Delivered', [[27, 0, 1]]],
  [1020, 'u-010', 7, 'Confirmed', [[7, 0, 1]]],
  [1021, 'u-010', 0, 'Pending', [[29, 3, 2]]],
  [1022, 'u-012', 5, 'Shipped', [[37, 2, 1]]],
  [1023, 'u-002', 120, 'Delivered', [[23, 0, 1]]],
  [1024, 'u-004', 130, 'Delivered', [[43, 1, 1]]],
];

const rules = siteConfig.defaultSettings;

export const ordersSeed = spec.map(([num, userId, age, status, lines]) => {
  const user = usersSeed.find((u) => u.id === userId);
  const address = addressesSeed.find((a) => a.userId === userId && a.isDefault);
  const items = lines.map(([pi, vi, qty]) => {
    const p = productsSeed[pi];
    const v = p.variants[vi % p.variants.length];
    return { productId: p.id, variantId: v.id, slug: p.slug, name: p.name, brand: p.brand, image: p.images[0], color: v.color, size: v.size, qty, price: p.price, mrp: p.mrp };
  });
  const createdAt = daysAgoISO(age);
  const delivered = status === 'Delivered';
  return {
    id: `LW${num}`,
    userId,
    customer: { name: user.name, email: user.email, phone: user.phone },
    items,
    shippingAddress: { name: address.name, phone: address.phone, line1: address.line1, line2: address.line2, city: address.city, state: address.state, pincode: address.pincode },
    pricing: calcTotals(items, rules),
    paymentMethod: 'Cash on Delivery',
    paymentStatus: delivered ? 'Paid' : status === 'Cancelled' ? 'Cancelled' : 'Pending',
    status,
    timeline: buildTimeline(status, createdAt),
    createdAt,
  };
});
