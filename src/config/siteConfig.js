export const siteConfig = {
  name: 'LW Mart',
  tagline: 'Everything You Need. All in One Place.',
  supportEmail: 'support@lwmart.in',
  supportPhone: '1800-123-4567',
  currency: 'INR',
  pageSize: 12,
  maxQtyPerOrder: 10,
  // Defaults for store settings. Admin > Settings overrides these.
  defaultSettings: {
    storeName: 'LW Mart',
    supportEmail: 'support@lwmart.in',
    supportPhone: '1800-123-4567',
    deliveryCharge: 49,
    freeDeliveryAbove: 499,
    lowStockThreshold: 5,
    codEnabled: true,
    codLimit: 250000,
  },
  demoCustomer: { email: 'demo@lwmart.in', password: 'Demo@123' },
  demoAdmin: { email: 'admin@lwmart.in', password: 'Admin@123' },
};

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
export const TRACKING_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export const SORT_OPTIONS = [
  { value: 'popularity', label: 'Popularity' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'discount', label: 'Maximum Discount' },
];

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab',
  'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];
