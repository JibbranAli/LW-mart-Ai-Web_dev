export const isEmail = (v = '') => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v = '') => /^[6-9]\d{9}$/.test(v.trim());
export const isPincode = (v = '') => /^[1-9]\d{5}$/.test(v.trim());

export const validators = {
  required: (label) => (v) => (String(v ?? '').trim() ? '' : `${label} is required`),
  email: (v) => (!String(v ?? '').trim() ? 'Email is required' : isEmail(v) ? '' : 'Enter a valid email address'),
  phone: (v) => (!String(v ?? '').trim() ? 'Phone number is required' : isPhone(v) ? '' : 'Enter a valid 10-digit mobile number'),
  pincode: (v) => (!String(v ?? '').trim() ? 'PIN code is required' : isPincode(v) ? '' : 'Enter a valid 6-digit PIN code'),
  password: (v) => {
    if (!v) return 'Password is required';
    if (v.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Use both letters and numbers';
    return '';
  },
};

// Runs a map of { field: (value, allValues) => errorMessage } and returns only the errors.
export const runValidation = (values, rules) => {
  const errors = {};
  Object.entries(rules).forEach(([field, rule]) => {
    const msg = rule(values[field], values);
    if (msg) errors[field] = msg;
  });
  return errors;
};
