import { useId } from 'react';

// Label + control + error message. Pass `as="select"` or `as="textarea"` for those controls.
export const FormField = ({ label, error, hint, as = 'input', children, className = '', required, ...rest }) => {
  const id = useId();
  const Control = as;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <Control id={id} aria-invalid={!!error} className={`input ${error ? 'input-error' : ''} ${as === 'textarea' ? 'min-h-[96px]' : ''}`} {...rest}>
        {children}
      </Control>
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export const FormAlert = ({ type = 'error', children }) =>
  children ? (
    <div role="alert" className={`rounded-lg border px-3 py-2.5 text-sm ${type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-800'}`}>
      {children}
    </div>
  ) : null;
