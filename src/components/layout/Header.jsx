import { useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, MapPin, Menu, ShoppingCart, User, ChevronDown, Package, MapPinned, LogOut, UserCircle } from 'lucide-react';
import { Logo } from '../common/Logo';
import { SearchBar } from './SearchBar';
import { MobileMenu } from './MobileMenu';
import { useAuthStore } from '../../stores/useAuthStore';
import { useCartStore, selectCount } from '../../stores/useCartStore';
import { useWishlistStore } from '../../stores/useWishlistStore';
import { useCategories } from '../../hooks/useCategories';
import { useClickOutside } from '../../hooks/useClickOutside';
import { toast } from '../../stores/useUIStore';

const CountBadge = ({ count }) =>
  count > 0 ? (
    <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-navy-900">{count > 99 ? '99+' : count}</span>
  ) : null;

const AccountMenu = () => {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    toast.info('You have been signed out');
    navigate('/');
  };
  const item = 'flex items-center gap-2 rounded px-3 py-2 text-sm text-ink hover:bg-gray-100';

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-1.5 rounded px-2 py-1.5 text-left text-white hover:bg-white/10">
        <UserCircle size={26} className="sm:hidden" />
        <span className="hidden leading-tight sm:block">
          <span className="block text-[11px] text-gray-300">Hello, {user ? user.name.split(' ')[0] : 'sign in'}</span>
          <span className="flex items-center gap-1 text-sm font-bold">Account <ChevronDown size={13} /></span>
        </span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-1 w-64 rounded-lg border bg-white p-2 text-ink shadow-xl animate-fade-in">
          {user ? (
            <>
              <div className="border-b px-3 pb-2 pt-1">
                <p className="truncate text-sm font-bold">{user.name}</p>
                <p className="truncate text-xs text-gray-500">{user.email}</p>
              </div>
              {user.role === 'admin' && <Link to="/admin" onClick={() => setOpen(false)} className={item}><User size={16} /> Admin portal</Link>}
              <Link to="/account" onClick={() => setOpen(false)} className={item}><User size={16} /> My profile</Link>
              <Link to="/account/orders" onClick={() => setOpen(false)} className={item}><Package size={16} /> My orders</Link>
              <Link to="/account/addresses" onClick={() => setOpen(false)} className={item}><MapPinned size={16} /> Saved addresses</Link>
              <Link to="/wishlist" onClick={() => setOpen(false)} className={item}><Heart size={16} /> Wishlist</Link>
              <button onClick={handleLogout} className={`${item} w-full`}><LogOut size={16} /> Sign out</button>
            </>
          ) : (
            <div className="p-2 text-center">
              <Link to="/login" onClick={() => setOpen(false)} className="btn-primary w-full">Sign in</Link>
              <p className="mt-2 text-xs text-gray-600">New customer? <Link to="/register" onClick={() => setOpen(false)} className="link">Create an account</Link></p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const NavDropdown = ({ category }) => (
  <div className="group relative">
    <NavLink to={`/category/${category.slug}`} className="flex items-center gap-1 whitespace-nowrap rounded px-2.5 py-1.5 text-sm text-white hover:bg-white/10">
      {category.name} {category.children.length > 0 && <ChevronDown size={13} />}
    </NavLink>
    {category.children.length > 0 && (
      <div className="invisible absolute left-0 top-full z-40 w-52 rounded-lg border bg-white p-1.5 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <Link to={`/category/${category.slug}`} className="block rounded px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100">All {category.name}</Link>
        {category.children.map((c) => (
          <Link key={c.id} to={`/category/${c.slug}`} className="block rounded px-3 py-2 text-sm text-ink hover:bg-gray-100">{c.name}</Link>
        ))}
      </div>
    )}
  </div>
);

export const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const cartCount = useCartStore(selectCount);
  const wishCount = useWishlistStore((s) => s.ids.length);
  const tree = useCategories();

  return (
    <header className="sticky top-0 z-40 shadow-md">
      <div className="bg-navy-900">
        <div className="container-page flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 lg:flex-nowrap">
          <button onClick={() => setMenuOpen(true)} className="rounded p-1.5 text-white hover:bg-white/10 lg:hidden" aria-label="Open menu">
            <Menu size={24} />
          </button>
          <Logo showTagline />
          <div className="hidden items-center gap-1.5 rounded px-2 py-1 text-white xl:flex">
            <MapPin size={18} className="text-brand" />
            <span className="leading-tight">
              <span className="block text-[11px] text-gray-300">Delivering across</span>
              <span className="text-sm font-bold">India</span>
            </span>
          </div>
          <div className="order-last w-full lg:order-none lg:flex-1"><SearchBar /></div>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <AccountMenu />
            <Link to="/wishlist" className="relative rounded p-2 text-white hover:bg-white/10" aria-label={`Wishlist, ${wishCount} items`}>
              <Heart size={24} />
              <CountBadge count={wishCount} />
            </Link>
            <Link to="/cart" className="relative flex items-center gap-1.5 rounded p-2 text-white hover:bg-white/10" aria-label={`Cart, ${cartCount} items`}>
              <span className="relative"><ShoppingCart size={26} /><CountBadge count={cartCount} /></span>
              <span className="hidden text-sm font-bold sm:inline">Cart</span>
            </Link>
          </div>
        </div>
      </div>
      <nav className="hidden bg-navy-800 lg:block" aria-label="Categories">
        <div className="container-page flex items-center gap-1 py-1">
          <button onClick={() => setMenuOpen(true)} className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-sm font-semibold text-white hover:bg-white/10">
            <Menu size={18} /> All
          </button>
          <Link to="/products?sort=discount&discount=20" className="rounded px-2.5 py-1.5 text-sm font-semibold text-brand hover:bg-white/10">Today's Deals</Link>
          {tree.map((c) => <NavDropdown key={c.id} category={c} />)}
          <Link to="/products?sort=popularity" className="rounded px-2.5 py-1.5 text-sm text-white hover:bg-white/10">Best Sellers</Link>
          <Link to="/products?sort=newest" className="rounded px-2.5 py-1.5 text-sm text-white hover:bg-white/10">New Arrivals</Link>
          <span className="ml-auto hidden text-xs font-medium text-gray-300 xl:block">Everything You Need. All in One Place.</span>
        </div>
      </nav>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} tree={tree} />
    </header>
  );
};
