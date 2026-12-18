import { useMemo } from 'react';
import { useCartStore } from '../stores/useCartStore';
import { calcTotals } from '../utils/pricing';

// Totals for either the whole cart or a custom list of items (e.g. Buy Now).
export const useCartTotals = (customItems) => {
  const items = useCartStore((s) => s.items);
  const rules = useCartStore((s) => s.rules);
  const list = customItems || items;
  return useMemo(() => calcTotals(list, rules), [list, rules]);
};
