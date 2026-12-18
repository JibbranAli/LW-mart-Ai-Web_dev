import { Link } from 'react-router-dom';
import { ProductImage } from '../common/ProductImage';
import { Skeleton } from '../common/Skeleton';

// Shows every active category that has no children, so new categories appear automatically.
export const CategoryTiles = ({ tree }) => {
  const leaves = tree.flatMap((c) => (c.children.length ? c.children : [c]));
  return (
    <section className="card p-4 sm:p-5" aria-label="Shop by category">
      <h2 className="mb-3 text-lg font-extrabold sm:text-xl">Shop by category</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tree.length === 0 && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}
        {leaves.map((c) => (
          <Link key={c.id} to={`/category/${c.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-navy-800">
            <ProductImage src={c.image} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3">
              <h3 className="text-base font-bold text-white sm:text-lg">{c.name}</h3>
              <p className="text-xs text-gray-200">{c.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};
