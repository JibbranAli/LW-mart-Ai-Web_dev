import { TRACKING_STEPS } from '../config/siteConfig';

const STEP_NOTES = {
  Pending: 'Order placed. Waiting for confirmation.',
  Confirmed: 'Seller confirmed your order.',
  Processing: 'Your items are being packed.',
  Shipped: 'Order handed to the delivery partner.',
  Delivered: 'Order delivered successfully.',
  Cancelled: 'Order was cancelled.',
};

export const statusNote = (status) => STEP_NOTES[status] || '';

// Creates the history entries for an order that has already reached `status`.
export const buildTimeline = (status, createdAt) => {
  const start = new Date(createdAt).getTime();
  const steps = status === 'Cancelled' ? ['Pending', 'Cancelled'] : TRACKING_STEPS.slice(0, TRACKING_STEPS.indexOf(status) + 1);
  return steps.map((s, i) => ({ status: s, date: new Date(start + i * 14 * 3600 * 1000).toISOString(), note: STEP_NOTES[s] }));
};

export const statusColor = (status) =>
  ({
    Pending: 'bg-amber-100 text-amber-800',
    Confirmed: 'bg-sky-100 text-sky-800',
    Processing: 'bg-indigo-100 text-indigo-800',
    Shipped: 'bg-purple-100 text-purple-800',
    Delivered: 'bg-green-100 text-green-800',
    Cancelled: 'bg-red-100 text-red-700',
    Paid: 'bg-green-100 text-green-800',
    Refunded: 'bg-gray-200 text-gray-700',
    Failed: 'bg-red-100 text-red-700',
    Active: 'bg-green-100 text-green-800',
    Suspended: 'bg-red-100 text-red-700',
    Inactive: 'bg-gray-200 text-gray-700',
  })[status] || 'bg-gray-100 text-gray-700';
