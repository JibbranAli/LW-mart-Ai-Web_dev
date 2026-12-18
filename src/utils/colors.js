const COLOR_MAP = {
  black: '#111827', white: '#FFFFFF', grey: '#9CA3AF', gray: '#9CA3AF', silver: '#D1D5DB', blue: '#2563EB',
  navy: '#1E3A5F', red: '#DC2626', maroon: '#7F1D1D', green: '#16A34A', olive: '#6B7B3A', emerald: '#047857',
  yellow: '#FACC15', mustard: '#D4A017', orange: '#F97316', pink: '#EC4899', rose: '#F43F5E', purple: '#7C3AED',
  violet: '#8B5CF6', lavender: '#C4B5FD', brown: '#7C4A21', beige: '#D9C7A3', cream: '#F5EBD6', khaki: '#BDB76B',
  teal: '#0D9488', gold: '#D4AF37', titanium: '#8E8E93', midnight: '#1B2433', starlight: '#EFE9DF', indigo: '#4338CA',
  charcoal: '#374151', peach: '#FBBF93', mint: '#A7F3D0', sky: '#7DD3FC', wine: '#722F37', coral: '#FF7F6B', ivory: '#FFFFF0',
};

// Finds a CSS colour for a colour name like "Midnight Black" by checking each word.
export const colorToHex = (name = '') => {
  const words = name.toLowerCase().split(/[\s/-]+/).reverse();
  for (const w of words) if (COLOR_MAP[w]) return COLOR_MAP[w];
  return '#9CA3AF';
};
