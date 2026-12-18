import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const PromoBanners = () => (
  <div className="grid gap-3 md:grid-cols-2">
    <Link to="/products?sort=discount&discount=30" className="group flex items-center justify-between rounded-xl bg-brand p-6 text-navy-900">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider">Mega savings</p>
        <h3 className="mt-1 text-2xl font-extrabold">30% off and more</h3>
        <p className="mt-1 text-sm">Hand-picked deals across every category.</p>
      </div>
      <ArrowRight className="transition-transform group-hover:translate-x-1" />
    </Link>
    <Link to="/category/laptops?a_ram=16%20GB" className="group flex items-center justify-between rounded-xl bg-navy-800 p-6 text-white">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">Built for performance</p>
        <h3 className="mt-1 text-2xl font-extrabold">16 GB RAM laptops</h3>
        <p className="mt-1 text-sm text-gray-300">Multitask without slowing down.</p>
      </div>
      <ArrowRight className="text-brand transition-transform group-hover:translate-x-1" />
    </Link>
  </div>
);
