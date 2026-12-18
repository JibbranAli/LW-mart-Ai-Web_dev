import { Link, useNavigate } from 'react-router-dom';
import { Drawer } from '../common/Modal';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from '../../stores/useUIStore';

export const MobileMenu = ({ open, onClose, tree }) => {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const row = 'block px-5 py-2.5 text-sm text-ink hover:bg-gray-100';

  const handleLogout = async () => {
    onClose();
    await logout();
    toast.info('You have been signed out');
    navigate('/');
  };

  return (
    <Drawer open={open} onClose={onClose} title={user ? `Hello, ${user.name.split(' ')[0]}` : 'Welcome to LW Mart'}>
      <div onClick={(e) => e.target.closest('a') && onClose()}>
        {!user && (
          <div className="flex gap-2 border-b p-4">
            <Link to="/login" className="btn-primary flex-1">Sign in</Link>
            <Link to="/register" className="btn-outline flex-1">Register</Link>
          </div>
        )}
        <p className="px-5 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-gray-500">Shop by category</p>
        {tree.map((c) => (
          <div key={c.id}>
            <Link to={`/category/${c.slug}`} className={`${row} font-semibold`}>{c.name}</Link>
            {c.children.map((s) => <Link key={s.id} to={`/category/${s.slug}`} className={`${row} pl-9 text-gray-700`}>{s.name}</Link>)}
          </div>
        ))}
        <p className="px-5 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-gray-500">Explore</p>
        <Link to="/products?sort=discount&discount=20" className={row}>Today's Deals</Link>
        <Link to="/products?sort=popularity" className={row}>Best Sellers</Link>
        <Link to="/products?sort=newest" className={row}>New Arrivals</Link>
        <p className="px-5 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-gray-500">My account</p>
        <Link to="/account" className={row}>Profile</Link>
        <Link to="/account/orders" className={row}>My orders</Link>
        <Link to="/wishlist" className={row}>Wishlist</Link>
        <Link to="/cart" className={row}>Cart</Link>
        {user && <button onClick={handleLogout} className={`${row} w-full text-left`}>Sign out</button>}
      </div>
    </Drawer>
  );
};
