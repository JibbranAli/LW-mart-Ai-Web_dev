import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { ProductImage } from '../common/ProductImage';
import { Rating } from '../common/Rating';
import { Price } from '../common/Price';
import { useWishlistStore } from '../../stores/useWishlistStore';

export const ProductCard = ({ product, compact = false }) => {
  const wished = useWishlistStore((s) => s.ids.includes(product.id));
  const toggle = useWishlistStore((s) => s.toggle);
  const out = !product.inStock;
  const low = product.inStock && product.stock <= 5;

  return (
    <article className={`card group relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md ${compact ? 'w-44 shrink-0 sm:w-52' : ''}`}>
      <button
        onClick={() => toggle(product.id)}
        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={wished}
        className="absolute right-2 top-2 z-10 rounded-full bg-white/90 p-1.5 shadow hover:bg-white"
      >
        <Heart size={18} className={wished ? 'fill-red-500 text-red-500' : 'text-gray-600'} />
      </button>
      {product.discount >= 10 && !out && (
        <span className="absolute left-0 top-3 z-10 rounded-r bg-brand px-2 py-0.5 text-xs font-bold text-navy-900">{product.discount}% OFF</span>
      )}
      <Link to={`/product/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/5] overflow-hidden bg-gray-50">
          <ProductImage src={product.images[0]} alt={product.name} className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${out ? 'opacity-50 grayscale' : ''}`} />
          {out && <span className="absolute inset-x-0 bottom-0 bg-navy-900/80 py-1 text-center text-xs font-semibold text-white">Out of stock</span>}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{product.brand}</p>
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-ink group-hover:text-brand-dark">{product.name}</h3>
          <Rating value={product.rating} count={product.reviewCount} />
          <div className="mt-auto pt-1">
            <Price price={product.price} mrp={product.mrp} discount={product.discount} />
            {low && <p className="mt-1 text-xs font-medium text-red-600">Only {product.stock} left</p>}
          </div>
        </div>
      </Link>
    </article>
  );
};
