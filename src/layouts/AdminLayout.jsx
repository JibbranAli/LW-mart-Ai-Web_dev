import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Tags, Boxes, ShoppingBag, Users, Settings, Menu, LogOut, ExternalLink, X } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { useAuthStore } from '../stores/useAuthStore';
import { toast } from '../stores/useUIStore';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const Sidebar = ({ onNavigate }) => (
  <div className="flex h-full flex-col bg-navy-900 text-white">
    <div className="flex items-center justify-between px-4 py-4">
      <div><Logo to="/admin" size={36} /><p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-brand">Admin portal</p></div>
    </div>
    <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Admin">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand text-navy-900' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}>
          <Icon size={18} /> {label}
        </NavLink>
      ))}
    </nav>
    <Link to="/" className="m-3 flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm text-gray-300 hover:bg-white/10"><ExternalLink size={16} /> View storefront</Link>
  </div>
);

export const AdminLayout = () => {
  const [open, setOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out of the admin portal');
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-surface lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block"><Sidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 animate-slide-right">
            <button onClick={() => setOpen(false)} className="absolute right-2 top-3 z-10 rounded p-1 text-white hover:bg-white/10" aria-label="Close menu"><X size={20} /></button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-4 py-3 shadow-sm">
        <button onClick={() => setOpen(true)} className="rounded p-1.5 hover:bg-gray-100 lg:hidden" aria-label="Open admin menu"><Menu size={22} /></button>
        <p className="hidden text-sm font-semibold text-gray-500 lg:block">LW Mart Admin</p>
        <div className="flex items-center gap-3">
          <div className="text-right leading-tight"><p className="text-sm font-bold">{user?.name}</p><p className="text-xs text-gray-500">Administrator</p></div>
          <button onClick={handleLogout} className="btn-outline btn-sm"><LogOut size={14} /> Logout</button>
        </div>
      </header>
      <main className="p-4 sm:p-6"><Outlet /></main>
    </div>
  );
};
