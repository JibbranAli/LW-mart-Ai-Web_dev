import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, ShoppingCart } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useCartStore } from '../stores/useCartStore';
import { useCartTotals } from '../hooks/useCartTotals';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useForm } from '../hooks/useForm';
import { useAsync } from '../hooks/useAsync';
import { customerService } from '../services/customerService';
import { orderService } from '../services/orderService';
import { adminService } from '../services/adminService';
import { CheckoutStepper } from '../components/checkout/CheckoutStepper';
import { OrderSummary } from '../components/cart/OrderSummary';
import { AddressForm, AddressText } from '../components/account/AddressForm';
import { EmptyState } from '../components/common/EmptyState';
import { FormField, FormAlert } from '../components/common/FormField';
import { Button } from '../components/common/Button';
import { ProductImage } from '../components/common/ProductImage';
import { validators } from '../utils/validators';
import { formatPrice } from '../utils/format';
import { toast } from '../stores/useUIStore';

const Panel = ({ title, children }) => (
  <section className="card p-4 sm:p-6"><h2 className="mb-4 text-lg font-extrabold">{title}</h2>{children}</section>
);

const CheckoutPage = () => {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const cartItems = useCartStore((s) => s.items);
  const buyNowItem = useCartStore((s) => s.buyNowItem);
  const rules = useCartStore((s) => s.rules);
  const clearCart = useCartStore((s) => s.clear);
  const items = buyNowItem ? [buyNowItem] : cartItems;
  const totals = useCartTotals(items);

  const addresses = useAsync(() => customerService.getAddresses(user.id), [user.id]);
  const settings = useAsync(() => adminService.getSettings(), []);

  const [step, setStep] = useState(0);
  const [customer, setCustomer] = useState(null);
  const [addressId, setAddressId] = useState('');
  const [newAddress, setNewAddress] = useState(null);
  const [adding, setAdding] = useState(false);
  const [payment, setPayment] = useState('Cash on Delivery');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // preselect the default saved address
  useEffect(() => {
    if (addresses.data && !addressId && !newAddress) {
      setAddressId(addresses.data[0]?.id || '');
      setAdding(addresses.data.length === 0);
    }
  }, [addresses.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const customerForm = useForm(
    { name: user.name, email: user.email, phone: user.phone || '' },
    { name: (v) => (v.trim().length < 2 ? 'Enter your full name' : ''), email: validators.email, phone: validators.phone },
    async (v) => { setCustomer(v); setStep(1); },
  );

  if (items.length === 0 && step < 4) {
    return <div className="container-page py-8"><EmptyState icon={ShoppingCart} title="Nothing to check out" message="Your cart is empty. Add a few products first." actionLabel="Continue shopping" actionTo="/" /></div>;
  }

  const selectedAddress = newAddress || addresses.data?.find((a) => a.id === addressId);

  const saveNewAddress = async (values) => {
    const { saveToBook, ...address } = values;
    if (saveToBook) {
      const saved = await customerService.saveAddress(user.id, address);
      await addresses.reload();
      setAddressId(saved.id);
      setNewAddress(null);
    } else {
      setNewAddress({ ...address, id: 'temp' });
      setAddressId('');
    }
    setAdding(false);
  };

  const chooseAddress = () => {
    if (!selectedAddress) return setError('Select a delivery address or add a new one');
    setError('');
    setStep(2);
  };

  const placeOrder = async () => {
    setPlacing(true);
    setError('');
    try {
      const order = await orderService.placeOrder({ userId: user.id, customer, address: selectedAddress, items, paymentMethod: payment });
      setStep(4); // prevents the "empty cart" screen from flashing while the cart clears
      await clearCart();
      toast.success(`Order ${order.id} placed successfully`);
      navigate(`/order-success/${order.id}`, { replace: true });
    } catch (e) {
      setError(e.message);
      setPlacing(false);
    }
  };

  const codOk = settings.data ? settings.data.codEnabled && totals.total <= settings.data.codLimit : true;

  return (
    <div className="container-page py-4">
      <h1 className="mb-4 text-2xl font-extrabold">Checkout</h1>
      <CheckoutStepper current={step} />
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {step === 0 && (
            <Panel title="1. Customer information">
              <form onSubmit={customerForm.handleSubmit} className="space-y-4" noValidate>
                <FormField label="Full name" name="name" value={customerForm.values.name} onChange={customerForm.handleChange} error={customerForm.errors.name} required />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Email" name="email" type="email" value={customerForm.values.email} onChange={customerForm.handleChange} error={customerForm.errors.email} hint="Order updates are sent here" required />
                  <FormField label="Mobile number" name="phone" type="tel" inputMode="numeric" maxLength={10} value={customerForm.values.phone} onChange={customerForm.handleChange} error={customerForm.errors.phone} required />
                </div>
                <div className="flex justify-end"><Button type="submit">Continue to shipping</Button></div>
              </form>
            </Panel>
          )}

          {step === 1 && (
            <Panel title="2. Shipping address">
              <FormAlert>{error}</FormAlert>
              {!adding && (
                <div className="space-y-3">
                  {(addresses.data || []).map((a) => (
                    <label key={a.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${addressId === a.id && !newAddress ? 'border-brand bg-brand-soft' : 'border-gray-200'}`}>
                      <input type="radio" name="address" className="mt-1 accent-brand" checked={addressId === a.id && !newAddress} onChange={() => { setAddressId(a.id); setNewAddress(null); }} />
                      <div><span className="mb-1 inline-block rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold">{a.label}{a.isDefault ? ' · Default' : ''}</span><AddressText a={a} /></div>
                    </label>
                  ))}
                  {newAddress && (
                    <label className="flex cursor-pointer gap-3 rounded-xl border border-brand bg-brand-soft p-4">
                      <input type="radio" name="address" className="mt-1 accent-brand" checked readOnly />
                      <div><span className="mb-1 inline-block rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold">Delivery only</span><AddressText a={newAddress} /></div>
                    </label>
                  )}
                  <button className="btn-outline" onClick={() => setAdding(true)}>+ Add a new address</button>
                </div>
              )}
              {adding && (
                <AddressForm onSubmit={saveNewAddress} onCancel={addresses.data?.length || newAddress ? () => setAdding(false) : undefined} submitLabel="Use this address" showDefault={false} showSaveToBook />
              )}
              {!adding && (
                <div className="mt-5 flex justify-between"><Button variant="outline" onClick={() => setStep(0)}>Back</Button><Button onClick={chooseAddress}>Review order</Button></div>
              )}
            </Panel>
          )}

          {step === 2 && (
            <Panel title="3. Review your order">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border p-4"><h3 className="mb-1 text-sm font-bold">Customer</h3><p className="text-sm text-gray-700">{customer.name}<br />{customer.email}<br />{customer.phone}</p><button onClick={() => setStep(0)} className="link mt-2 text-xs">Change</button></div>
                <div className="rounded-xl border p-4"><h3 className="mb-1 text-sm font-bold">Deliver to</h3><AddressText a={selectedAddress} /><button onClick={() => setStep(1)} className="link mt-2 text-xs">Change</button></div>
              </div>
              <ul className="mt-4 divide-y rounded-xl border">
                {items.map((i) => (
                  <li key={i.key} className="flex gap-3 p-3">
                    <ProductImage src={i.image} alt={i.name} className="h-16 w-16 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1 text-sm"><p className="line-clamp-2 font-medium">{i.name}</p><p className="text-xs text-gray-600">{[i.color, i.size].filter(Boolean).join(' · ')} · Qty {i.qty}</p></div>
                    <p className="text-sm font-bold">{formatPrice(i.price * i.qty)}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex justify-between"><Button variant="outline" onClick={() => setStep(1)}>Back</Button><Button onClick={() => setStep(3)}>Continue to payment</Button></div>
            </Panel>
          )}

          {step === 3 && (
            <Panel title="4. Payment method">
              <FormAlert>{error}</FormAlert>
              <label className={`mt-2 flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${codOk ? 'border-brand bg-brand-soft' : 'border-gray-200 opacity-60'}`}>
                <input type="radio" name="payment" className="mt-1 accent-brand" checked={payment === 'Cash on Delivery'} onChange={() => setPayment('Cash on Delivery')} disabled={!codOk} />
                <div>
                  <p className="flex items-center gap-2 font-bold"><Banknote size={18} /> Cash on Delivery</p>
                  <p className="text-sm text-gray-600">Pay in cash when your order arrives. (Simulated. No real payment is taken.)</p>
                  {!codOk && <p className="mt-1 text-xs font-semibold text-red-600">Cash on Delivery is not available for this order.</p>}
                </div>
              </label>
              <p className="mt-3 text-xs text-gray-500">Online payments will be added in a later release.</p>
              <div className="mt-5 flex justify-between"><Button variant="outline" onClick={() => setStep(2)} disabled={placing}>Back</Button><Button onClick={placeOrder} loading={placing} disabled={!codOk}>Place order · {formatPrice(totals.total)}</Button></div>
            </Panel>
          )}
        </div>
        <div className="lg:sticky lg:top-[140px] lg:self-start">
          <OrderSummary totals={totals} rules={rules} title={`Order summary (${items.length} ${items.length === 1 ? 'product' : 'products'})`}>
            {buyNowItem && <p className="text-xs text-gray-600">You are buying this item directly. <Link to="/cart" className="link" onClick={() => useCartStore.getState().setBuyNowItem(null)}>Go to cart instead</Link></p>}
          </OrderSummary>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
