import { Link, Outlet } from 'react-router-dom';
import { Logo } from '../components/common/Logo';

// Minimal layout for sign in / register pages.
export const AuthLayout = () => (
  <div className="flex min-h-screen flex-col items-center bg-surface px-4 py-8">
    <Logo variant="dark" size={44} />
    <div className="mt-6 w-full max-w-md"><Outlet /></div>
    <p className="mt-6 text-xs text-gray-500">
      © {new Date().getFullYear()} LW Mart · <Link to="/" className="hover:underline">Back to store</Link>
    </p>
  </div>
);
