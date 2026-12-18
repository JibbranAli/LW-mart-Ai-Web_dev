import { Link } from 'react-router-dom';

export const EmptyState = ({ icon: Icon, title, message, actionLabel, actionTo, onAction }) => (
  <div className="card flex flex-col items-center px-6 py-14 text-center">
    {Icon && (
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-brand-dark">
        <Icon size={30} />
      </span>
    )}
    <h2 className="text-lg font-bold text-ink">{title}</h2>
    {message && <p className="mt-1 max-w-md text-sm text-gray-600">{message}</p>}
    {actionLabel && actionTo && (
      <Link to={actionTo} className="btn-primary mt-5">{actionLabel}</Link>
    )}
    {actionLabel && onAction && (
      <button onClick={onAction} className="btn-primary mt-5">{actionLabel}</button>
    )}
  </div>
);

export const ErrorState = ({ message = 'Something went wrong.', onRetry }) => (
  <div className="card px-6 py-12 text-center" role="alert">
    <h2 className="text-lg font-bold">We could not load this</h2>
    <p className="mt-1 text-sm text-gray-600">{message}</p>
    {onRetry && <button onClick={onRetry} className="btn-primary mt-4">Try again</button>}
  </div>
);
