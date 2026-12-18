import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, ShoppingCart, Zap, Truck, RotateCcw, ShieldCheck, Banknote, PackageX, MapPin, Check } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useCartStore } from '../stores/useCartStore';
import { useWishlistStore } from '../stores/useWishlistStore';
import { makeCartItem } from '../services/cartService';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { Rating } from '../components/common/Rating';
import { Price } from '../components/common/Price';
import { QuantityInput } from '../components/common/QuantityInput';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import { ImageGallery } from '../components/product/ImageGallery';
import { ReviewList } from '../components/product/ReviewList';
import { ProductSection } from '../components/product/ProductSection';
import { getFilterGroup } from '../config/filterConfig';
import { siteConfig } from '../config/siteConfig';
import { colorToHex } from '../utils/colors';
import { addDays, formatDate, formatPrice } from '../utils/format';
import { isPincode } from '../utils/validators';
import { toast } from '../stores/useUIStore';

const unique = (arr) => [...new Set(arr)];

const DetailsSkeleton = () => (
  <div className="container-page grid gap-6 py-6 md:grid-cols-2">
    <Skeleton className="aspect-square" />
    <div className="space-y-3"><Skeleton className="h-5 w-1/4" /><Skeleton className="h-8 w-3/4" /><Skeleton className="h-5 w-1/3" /><Skeleton className="h-10 w-1/2" /><Skeleton className="h-32 w-full" /></div>
  </div>
);

const ProductDetailsPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data: product, loading } = useAsync(() => productService.getBySlug(slug), [slug]);
  const categories = useAsync(() => categoryService.getAll(), []);
  const reviews = useAsync(() => (product ? productService.getReviews(product) : Promise.resolve([])), [product?.id]);
  const related = useAsync(() => (product ? productService.getRelated(product) : Promise.resolve([])), [product?.id]);

  const addItem = useCartStore((s) => s.addItem);
  const setBuyNowItem = useCartStore((s) => s.setBuyNowItem);
  const rules = useCartStore((s) => s.rules);
  const wished = useWishlistStore((s) => (product ? s.ids.includes(product.id) : false));
  const toggleWish = useWishlistStore((s) => s.toggle);

  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [pin, setPin] = useState('');
  const [delivery, setDelivery] = useState(null);
  const [pinError, setPinError] = useState('');

  useDocumentTitle(product ? `${product.brand} ${product.name}` : loading ? 'Loading product' : 'Product not found');

  // Pick the first in-stock option when the product loads.
  useEffect(() => {
    if (!product) return;
    const first = product.variants.find((v) => v.stock > 0) || product.variants[0];
    setColor(first.color);
    setSize(first.size);
    setQty(1);
    setDelivery(null);
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const group = getFilterGroup(product?.group);
  const colors = useMemo(() => unique(product?.variants.map((v) => v.color) || []), [product]);
  const sizes = useMemo(() => unique(product?.variants.map((v) => v.size) || []), [product]);
  const variant = product?.variants.find((v) => v.color === color && v.size === size);
  const colorInStock = (c) => product.variants.some((v) => v.color === c && v.stock > 0);
  const sizeStock = (s) => product.variants.find((v) => v.color === color && v.size === s)?.stock || 0;

  const chooseColor = (c) => {
    setColor(c);
    setQty(1);
    // keep the size if it exists in this colour, otherwise move to an available one
    const keep = product.variants.find((v) => v.color === c && v.size === size && v.stock > 0);
    if (!keep) setSize((product.variants.find((v) => v.color === c && v.stock > 0) || product.variants.find((v) => v.color === c)).size);
  };

  if (loading && !product) return <DetailsSkeleton />;
  if (!product) {
    return <div className="container-page py-8"><EmptyState icon={PackageX} title="Product not found" message="The product you are looking for does not exist or has been removed." actionLabel="Continue shopping" actionTo="/products" /></div>;
  }

  const stock = variant?.stock || 0;
  const maxQty = Math.min(stock, siteConfig.maxQtyPerOrder);
  const purchasable = product.active && stock > 0;
  const unavailable = !product.active || !product.inStock;

  const cat = (categories.data || []).find((c) => c.id === product.categoryId);
  const crumbs = [{ label: 'Home', to: '/' }];
  const chain = [];
  for (let c = cat; c; c = (categories.data || []).find((x) => x.id === c.parentId)) chain.unshift(c);
  chain.forEach((c) => crumbs.push({ label: c.name, to: `/category/${c.slug}` }));
  crumbs.push({ label: product.name });

  const handleAdd = async () => {
    setAdding(true);
    const ok = await addItem(product, variant.id, qty);
    setAdding(false);
    if (ok) toast.success(`Added to cart: ${product.name}`);
  };

  const handleBuyNow = () => {
    setBuyNowItem(makeCartItem(product, variant, qty));
    navigate('/checkout');
  };

  const checkPin = (e) => {
    e.preventDefault();
    if (!isPincode(pin)) return setPinError('Enter a valid 6-digit PIN code');
    setPinError('');
    setDelivery({ pin, date: addDays(3 + (Number(pin[0]) % 3)) });
  };

  const stockLabel = !purchasable ? (
    <span className="font-semibold text-red-600">{unavailable ? 'Currently unavailable' : 'Out of stock for this option'}</span>
  ) : stock <= 5 ? (
    <span className="font-semibold text-red-600">Only {stock} left in stock. Order soon.</span>
  ) : (
    <span className="font-semibold text-green-700">In stock</span>
  );

  return (
    <div className="container-page py-4">
      <Breadcrumbs items={crumbs} />
      <div className="card grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <ImageGallery images={product.images} alt={product.name} />

        <div>
          <Link to={`/products?brand=${encodeURIComponent(product.brand)}`} className="link text-sm font-semibold">Visit the {product.brand} store</Link>
          <h1 className="mt-1 text-2xl font-extrabold leading-snug sm:text-3xl">{product.name}</h1>
          <a href="#reviews" className="mt-2 inline-block"><Rating value={product.rating} count={product.reviewCount} size={16} /></a>
          <hr className="my-4" />
          <Price price={product.price} mrp={product.mrp} discount={product.discount} size="lg" />
          <p className="mt-1 text-xs text-gray-500">Inclusive of all taxes. M.R.P. {formatPrice(product.mrp)}</p>
          <p className="mt-3 text-sm">{stockLabel}</p>

          {colors.length > 0 && colors[0] !== '' && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-bold">Colour: <span className="font-normal text-gray-700">{color}</span></p>
              <div className="flex flex-wrap gap-2.5">
                {colors.map((c) => (
                  <button key={c} onClick={() => chooseColor(c)} aria-label={`Colour ${c}${colorInStock(c) ? '' : ' (out of stock)'}`} aria-pressed={c === color} title={c}
                    className={`relative h-9 w-9 rounded-full border-2 p-0.5 ${c === color ? 'border-brand' : 'border-gray-300'} ${colorInStock(c) ? '' : 'opacity-40'}`}>
                    <span className="block h-full w-full rounded-full border border-black/10" style={{ background: colorToHex(c) }} />
                    {c === color && <Check size={14} className="absolute inset-0 m-auto text-white mix-blend-difference" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && sizes[0] !== '' && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-bold">{group.sizeLabel}: <span className="font-normal text-gray-700">{size}</span></p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const available = sizeStock(s) > 0;
                  return (
                    <button key={s} onClick={() => { setSize(s); setQty(1); }} aria-pressed={s === size}
                      className={`min-w-12 rounded-lg border px-3 py-2 text-sm font-semibold ${s === size ? 'border-brand bg-brand-soft' : 'border-gray-300 bg-white hover:border-gray-500'} ${available ? '' : 'text-gray-400 line-through'}`}>
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center gap-3">
            <span className="text-sm font-bold">Quantity</span>
            {purchasable ? <QuantityInput value={qty} max={maxQty} onChange={setQty} /> : <span className="text-sm text-gray-500">Not available</span>}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={handleAdd} disabled={!purchasable} loading={adding} className="flex-1 !py-3"><ShoppingCart size={18} /> Add to Cart</Button>
            <Button variant="dark" onClick={handleBuyNow} disabled={!purchasable} className="flex-1 !py-3"><Zap size={18} /> Buy Now</Button>
            <Button variant="outline" onClick={() => toggleWish(product.id)} aria-pressed={wished} className="!py-3">
              <Heart size={18} className={wished ? 'fill-red-500 text-red-500' : ''} /> {wished ? 'Wishlisted' : 'Add to Wishlist'}
            </Button>
          </div>

          <div className="mt-6 rounded-xl border bg-gray-50 p-4">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold"><Truck size={16} /> Delivery information</h2>
            <form onSubmit={checkPin} className="flex gap-2" noValidate>
              <div className="relative flex-1">
                <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="Enter delivery PIN code" aria-label="Delivery PIN code" className={`input !pl-8 ${pinError ? 'input-error' : ''}`} />
              </div>
              <button className="btn-outline">Check</button>
            </form>
            {pinError && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{pinError}</p>}
            {delivery && <p className="mt-2 text-sm text-green-700">Delivery to {delivery.pin} by <strong>{formatDate(delivery.date.toISOString(), { weekday: 'short', day: 'numeric', month: 'short' })}</strong></p>}
            <ul className="mt-3 grid gap-2 text-xs text-gray-700 sm:grid-cols-2">
              <li className="flex items-center gap-2"><Truck size={15} className="text-brand-dark" /> {product.price >= rules.freeDeliveryAbove ? 'Free delivery' : `Delivery ${formatPrice(rules.deliveryCharge)} (free above ${formatPrice(rules.freeDeliveryAbove)})`}</li>
              <li className="flex items-center gap-2"><RotateCcw size={15} className="text-brand-dark" /> 7-day easy returns</li>
              <li className="flex items-center gap-2"><Banknote size={15} className="text-brand-dark" /> Cash on Delivery available</li>
              <li className="flex items-center gap-2"><ShieldCheck size={15} className="text-brand-dark" /> Brand warranty included</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card p-4 sm:p-6" aria-labelledby="desc">
          <h2 id="desc" className="mb-3 text-lg font-extrabold">About this item</h2>
          <p className="text-sm leading-relaxed text-gray-700">{product.description}</p>
        </section>
        <section className="card p-4 sm:p-6" aria-labelledby="specs">
          <h2 id="specs" className="mb-3 text-lg font-extrabold">Technical specifications</h2>
          <table className="w-full text-sm">
            <tbody>
              {Object.entries(product.specifications).map(([k, v]) => (
                <tr key={k} className="border-b last:border-0">
                  <th scope="row" className="w-2/5 bg-gray-50 px-3 py-2 text-left font-medium text-gray-600">{k}</th>
                  <td className="px-3 py-2">{v}</td>
                </tr>
              ))}
              <tr><th scope="row" className="w-2/5 bg-gray-50 px-3 py-2 text-left font-medium text-gray-600">SKU</th><td className="px-3 py-2">{variant?.sku || '-'}</td></tr>
            </tbody>
          </table>
        </section>
      </div>

      <section id="reviews" className="card mt-4 p-4 sm:p-6" aria-labelledby="rev">
        <h2 id="rev" className="mb-4 text-lg font-extrabold">Customer reviews</h2>
        {reviews.loading ? <Skeleton className="h-40 w-full" /> : <ReviewList product={product} reviews={reviews.data || []} />}
      </section>

      <div className="mt-4">
        <ProductSection title="Related products" products={related.data} loading={related.loading} viewAllTo={cat ? `/category/${cat.slug}` : undefined} />
      </div>
    </div>
  );
};

export default ProductDetailsPage;
