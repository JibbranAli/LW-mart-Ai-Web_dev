import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Mail, Phone, ShieldCheck, Truck, RotateCcw, Headphones } from 'lucide-react';
import { Logo } from '../common/Logo';
import { siteConfig } from '../../config/siteConfig';
import { isEmail } from '../../utils/validators';
import { toast } from '../../stores/useUIStore';

const Column = ({ title, links }) => (
  <div>
    <h3 className="mb-3 text-sm font-bold text-white">{title}</h3>
    <ul className="space-y-2 text-sm text-gray-300">
      {links.map(([label, to]) => (
        <li key={label}><Link to={to} className="hover:text-brand hover:underline">{label}</Link></li>
      ))}
    </ul>
  </div>
);

export const Footer = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const subscribe = (e) => {
    e.preventDefault();
    if (!isEmail(email)) return setError('Enter a valid email address');
    setError('');
    setEmail('');
    toast.success('Thanks for subscribing. Deals are on their way.');
  };

  return (
    <footer className="mt-10">
      <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex w-full items-center justify-center gap-2 bg-navy-700 py-3 text-sm font-medium text-white hover:bg-navy-600">
        <ArrowUp size={16} /> Back to top
      </button>
      <div className="bg-navy-800 text-white">
        <div className="container-page grid gap-6 border-b border-white/10 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[[Truck, 'Free delivery', `On orders above ₹${siteConfig.defaultSettings.freeDeliveryAbove}`], [RotateCcw, '7-day returns', 'Easy replacement policy'], [ShieldCheck, 'Genuine products', '100% authentic brands'], [Headphones, 'Customer support', `${siteConfig.supportPhone}, 9am-9pm`]].map(([Icon, t, d]) => (
            <div key={t} className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/15 text-brand"><Icon size={22} /></span>
              <div><p className="text-sm font-bold">{t}</p><p className="text-xs text-gray-300">{d}</p></div>
            </div>
          ))}
        </div>
        <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-gray-300">{siteConfig.tagline} Shop phones, laptops and fashion from trusted brands at honest prices.</p>
            <form onSubmit={subscribe} className="mt-4 max-w-sm" noValidate>
              <label htmlFor="newsletter" className="mb-1 block text-xs font-semibold text-gray-300">Get deals in your inbox</label>
              <div className="flex gap-2">
                <input id="newsletter" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input !bg-white" />
                <button className="btn-primary shrink-0">Subscribe</button>
              </div>
              {error && <p className="mt-1 text-xs text-red-300" role="alert">{error}</p>}
            </form>
          </div>
          <Column title="Shop" links={[['Mobile Phones', '/category/mobile-phones'], ['Laptops', '/category/laptops'], ["Men's Clothing", '/category/mens-clothing'], ["Women's Clothing", '/category/womens-clothing'], ["Today's Deals", '/products?sort=discount&discount=20']]} />
          <Column title="My Account" links={[['Sign in', '/login'], ['My Orders', '/account/orders'], ['Saved Addresses', '/account/addresses'], ['Wishlist', '/wishlist'], ['Cart', '/cart']]} />
          <div>
            <h3 className="mb-3 text-sm font-bold">Contact</h3>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-center gap-2"><Phone size={14} className="text-brand" /> {siteConfig.supportPhone}</li>
              <li className="flex items-center gap-2"><Mail size={14} className="text-brand" /> {siteConfig.supportEmail}</li>
              <li><Link to="/admin/login" className="hover:text-brand hover:underline">Admin portal</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="bg-navy-900 py-4 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} LW Mart. All rights reserved. This is a demo store. No real orders or payments are processed.
      </div>
    </footer>
  );
};
