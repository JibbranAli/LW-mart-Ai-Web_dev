import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';

// Customer pages that need a signed-in customer.
export const ProtectedRoute = () => {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Outlet />;
};

// Login / register pages. Signed-in users are sent away.
export const GuestRoute = () => {
  const user = useAuthStore((s) => s.user);
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/account'} replace />;
  return <Outlet />;
};

// Admin portal pages.
export const AdminRoute = () => {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  if (!user || user.role !== 'admin') return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  return <Outlet />;
};

// Safe redirect target: only allow in-app paths.
export const safeRedirect = (value, fallback = '/account') => (value && value.startsWith('/') && !value.startsWith('//') ? value : fallback);
