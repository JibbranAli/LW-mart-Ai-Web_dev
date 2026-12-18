import { Link } from 'react-router-dom';
import { Trash2, Heart } from 'lucide-react';
import { ProductImage } from '../common/ProductImage';
import { QuantityInput } from '../common/QuantityInput';
import { formatPrice } from '../../utils/format';
import { siteConfig } from '../../config/siteConfig';

export const CartItemRow = ({ item, onQuantity, onRemove, onSave }) => {
  const max = Math.min(item.maxStock, siteConfig.maxQtyPerOrder);
  return (
    <li className="flex gap-3 border-b p-4 last:border-0 sm:gap-4">
      <Link to={`/product/${item.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-50 sm:h-28 sm:w-28">
        <ProductImage src={item.image} alt={item.name} className="h-full w-full object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase text-gray-500">{item.brand}</p>
        <Link to={`/product/${item.slug}`} className="line-clamp-2 font-medium hover:text-brand-dark">{item.name}</Link>
        <p className="mt-0.5 text-xs text-gray-600">
          {[item.color && `Colour: ${item.color}`, item.size && `Option: ${item.size}`].filter(Boolean).join(' · ')}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-2">
          <span className="text-lg font-bold">{formatPrice(item.price)}</span>
          {item.mrp > item.price && <span className="text-xs text-gray-500 line-through">{formatPrice(item.mrp)}</span>}
        </div>
        {item.qty >= item.maxStock && <p className="text-xs font-medium text-red-600">Maximum available quantity added</p>}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <QuantityInput size="sm" value={item.qty} max={max} onChange={(q) => onQuantity(item.key, q)} />
          <button onClick={() => onRemove(item.key)} className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"><Trash2 size={14} /> Remove</button>
          {onSave && <button onClick={() => onSave(item)} className="flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"><Heart size={14} /> Save for later</button>}
        </div>
      </div>
      <p className="hidden text-right text-sm font-bold sm:block">{formatPrice(item.price * item.qty)}</p>
    </li>
  );
};
