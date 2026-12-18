// Database rows (snake_case) -> the exact object shapes the mock services return (camelCase).
// If the frontend needs a new field, add it here and in BACKEND_CONTRACT.md.

const num = (v) => (v === null || v === undefined ? 0 : Number(v));

export const mapVariant = (v) => ({ id: v.id, sku: v.sku, color: v.color || '', size: v.size || '', stock: num(v.stock) });

// Row from public.product_catalog (or search_products items).
export const mapProduct = (r) => {
  const variants = (r.variants || []).map(mapVariant);
  const stock = r.stock ?? variants.reduce((s, v) => s + v.stock, 0);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    brand: r.brand,
    categoryId: r.category_id,
    categorySlug: r.category_slug,
    categoryName: r.category_name,
    group: r.filter_group || null,
    description: r.description || '',
    mrp: num(r.mrp),
    price: num(r.price),
    discount: num(r.discount),
    rating: num(r.rating),
    reviewCount: num(r.review_count),
    sold: num(r.sold),
    featured: !!r.featured,
    active: !!r.active,
    images: r.images || [],
    variants,
    attributes: r.attributes || {},
    specifications: r.specifications || {},
    tags: r.tags || [],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    stock: num(stock),
    inStock: r.in_stock ?? num(stock) > 0,
  };
};

export const mapCategory = (c) => ({
  id: c.id,
  slug: c.slug,
  name: c.name,
  parentId: c.parent_id,
  filterGroup: c.filter_group,
  icon: c.icon,
  image: c.image,
  description: c.description,
  active: c.active,
  order: c.sort_order,
});

export const mapProfile = (p) =>
  p && {
    id: p.id,
    name: p.name,
    email: p.email,
    phone: p.phone,
    role: p.role,
    status: p.status,
    provider: p.provider,
    prefs: p.prefs || {},
    createdAt: p.created_at,
    lastActiveAt: p.last_active_at,
  };

export const mapAddress = (a) => ({
  id: a.id,
  userId: a.user_id,
  label: a.label,
  name: a.name,
  phone: a.phone,
  line1: a.line1,
  line2: a.line2 || '',
  city: a.city,
  state: a.state,
  pincode: a.pincode,
  isDefault: a.is_default,
});

export const addressToRow = (userId, a) => ({
  user_id: userId,
  label: (a.label || 'Home').trim(),
  name: (a.name || '').trim(),
  phone: (a.phone || '').trim(),
  line1: (a.line1 || '').trim(),
  line2: (a.line2 || '').trim(),
  city: (a.city || '').trim(),
  state: (a.state || '').trim(),
  pincode: (a.pincode || '').trim(),
});

// Row from public.orders with embedded order_items and order_status_history.
export const mapOrder = (o) => ({
  id: o.id,
  userId: o.user_id,
  customer: { name: o.customer_name, email: o.customer_email, phone: o.customer_phone },
  items: (o.order_items || []).map((i) => ({
    productId: i.product_id,
    variantId: i.variant_id,
    slug: i.slug,
    name: i.name,
    brand: i.brand,
    image: i.image,
    color: i.color,
    size: i.size,
    qty: i.qty,
    price: num(i.price),
    mrp: num(i.mrp),
  })),
  shippingAddress: o.shipping_address,
  pricing: {
    itemCount: o.item_count,
    mrpTotal: num(o.mrp_total),
    discount: num(o.discount),
    subtotal: num(o.subtotal),
    delivery: num(o.delivery),
    total: num(o.total),
  },
  paymentMethod: o.payment_method,
  paymentStatus: o.payment_status,
  status: o.status,
  timeline: [...(o.order_status_history || [])]
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((h) => ({ status: h.status, date: h.created_at, note: h.note })),
  createdAt: o.created_at,
  updatedAt: o.updated_at,
});

export const ORDER_SELECT = '*, order_items(*), order_status_history(status, note, created_at)';

export const mapSettings = (s) => ({
  storeName: s.store_name,
  supportEmail: s.support_email,
  supportPhone: s.support_phone,
  deliveryCharge: num(s.delivery_charge),
  freeDeliveryAbove: num(s.free_delivery_above),
  lowStockThreshold: num(s.low_stock_threshold),
  codEnabled: !!s.cod_enabled,
  codLimit: num(s.cod_limit),
});

export const settingsToRow = (v) => {
  const row = {};
  const set = (key, col, fn = (x) => x) => {
    if (v[key] !== undefined) row[col] = fn(v[key]);
  };
  set('storeName', 'store_name', String);
  set('supportEmail', 'support_email', String);
  set('supportPhone', 'support_phone', String);
  set('deliveryCharge', 'delivery_charge', Number);
  set('freeDeliveryAbove', 'free_delivery_above', Number);
  set('lowStockThreshold', 'low_stock_threshold', (x) => Math.floor(Number(x)));
  set('codEnabled', 'cod_enabled', Boolean);
  set('codLimit', 'cod_limit', Number);
  return row;
};

export const mapReview = (r) => ({
  id: r.id,
  productId: r.product_id,
  userId: r.user_id,
  author: r.author_name,
  rating: r.rating,
  title: r.title,
  body: r.body,
  verified: r.verified,
  date: r.created_at,
  helpful: r.helpful,
});
