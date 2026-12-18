import { formatPrice } from '../../utils/format';

export const Price = ({ price, mrp, discount, size = 'md' }) => {
  const big = size === 'lg';
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold text-ink ${big ? 'text-3xl' : 'text-lg'}`}>{formatPrice(price)}</span>
      {mrp > price && (
        <>
          <span className={`text-gray-500 line-through ${big ? 'text-base' : 'text-xs'}`}>{formatPrice(mrp)}</span>
          <span className={`font-semibold text-green-700 ${big ? 'text-base' : 'text-xs'}`}>{discount}% off</span>
        </>
      )}
    </div>
  );
};
