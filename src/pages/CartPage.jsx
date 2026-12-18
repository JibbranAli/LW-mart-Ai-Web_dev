import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import { useCartStore } from '../stores/useCartStore';
import { useWishlistStore } from '../stores/useWishlistStore';
import { useCartTotals } from '../hooks/useCartTotals';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { CartItemRow } from '../components/cart/CartItemRow';
import { OrderSummary } from '../components/cart/OrderSummary';
import { EmptyState } from '../components/common/EmptyState';
import { FormAlert } from '../components/common/FormField';
import { toast } from '../stores/useUIStore';

const CartPage = () => {
  useDocumentTitle('Shopping Cart');
  const navigate = useNavigate();
  const { items, rules, updateQuantity, removeItem, refresh, setBuyNowItem } = useCartStore();
  const wishlist = useWishlistStore();
  const totals = useCartTotals();
  const [notices, setNotices] = useState([]);

  // Re-check stock and prices whenever the cart is opened.
  useEffect(() => {
    refresh().then(setNotices);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const saveForLater = async (item) => {
    if (!wishlist.ids.includes(item.productId)) await wishlist.toggle(item.productId);
    else toast.info('Already in your wishlist');
    await removeItem(item.key);
  };

  const checkout = () => {
    setBuyNowItem(null);
    navigate('/checkout');
  };

  return (
    <div className="container-page py-4">
      <h1 className="mb-4 text-2xl font-extrabold">Shopping Cart</h1>
      {notices.length > 0 && <div className="mb-3 space-y-2">{notices.map((n) => <FormAlert key={n}>{n}</FormAlert>)}</div>}
      {items.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty" message="Looks like you have not added anything yet. Explore today's deals and find something you love." actionLabel="Start shopping" actionTo="/" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <div className="card">
            <ul>{items.map((item) => <CartItemRow key={item.key} item={item} onQuantity={updateQuantity} onRemove={removeItem} onSave={saveForLater} />)}</ul>
            <div className="flex justify-between border-t p-4 text-sm"><Link to="/products" className="link font-semibold">Continue shopping</Link><span className="font-bold">Subtotal ({totals.itemCount} items): {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(totals.subtotal)}</span></div>
          </div>
          <div className="lg:sticky lg:top-[140px] lg:self-start">
            <OrderSummary totals={totals} rules={rules}>
              <button onClick={checkout} className="btn-primary w-full !py-3">Proceed to checkout <ArrowRight size={16} /></button>
              <Link to="/products" className="btn-outline w-full">Continue shopping</Link>
            </OrderSummary>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
