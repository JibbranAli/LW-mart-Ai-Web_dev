import { Spinner } from './Spinner';

const VARIANTS = { primary: 'btn-primary', dark: 'btn-dark', outline: 'btn-outline', danger: 'btn-danger', ghost: 'btn-ghost' };

export const Button = ({ variant = 'primary', size, loading = false, children, className = '', disabled, type = 'button', ...rest }) => (
  <button type={type} disabled={disabled || loading} className={`${VARIANTS[variant]} ${size === 'sm' ? 'btn-sm' : ''} ${className}`} {...rest}>
    {loading && <Spinner size={size === 'sm' ? 13 : 16} />}
    {children}
  </button>
);
