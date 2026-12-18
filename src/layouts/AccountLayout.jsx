import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { User, Package, MapPinned, Heart, Settings, LogOut } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { toast } from '../stores/useUIStore';

const LINKS = [
  { to: '/account', label: 'Profile', icon: User, end: true },
  { to: '/account/orders', label: 'My Orders', icon: Package },
  { to: '/account/addresses', label: 'Addresses', icon: MapPinned },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/settings', label: 'Settings', icon: Settings },
];

export const AccountLayout = () => {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('You have been signed out');
    navigate('/');
  };
  const cls = ({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-soft font-bold text-navy-900' : 'text-gray-700 hover:bg-gray-100'}`;

  return (
    <div className="container-page grid gap-4 py-4 md:grid-cols-[240px_1fr]">
      <aside className="card h-fit p-3 md:sticky md:top-[140px]">
        <div className="mb-3 hidden items-center gap-3 border-b px-2 pb-3 md:flex">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-800 font-bold text-white">{user.name[0]}</span>
          <div className="min-w-0"><p className="truncate text-sm font-bold">{user.name}</p><p className="truncate text-xs text-gray-500">{user.email}</p></div>
        </div>
        <nav aria-label="Account" className="no-scrollbar flex gap-1 overflow-x-auto md:flex-col">
          {LINKS.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={cls}><Icon size={17} /> {label}</NavLink>)}
          <button onClick={handleLogout} className="flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"><LogOut size={17} /> Logout</button>
        </nav>
      </aside>
      <div className="min-w-0"><Outlet /></div>
    </div>
  );
};
