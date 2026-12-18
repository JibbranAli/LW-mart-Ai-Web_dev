import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useCartStore } from '../../stores/useCartStore';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Toggle } from '../../components/common/Checkbox';
import { Button } from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/Modal';
import { PageLoader } from '../../components/common/Spinner';
import { validators } from '../../utils/validators';
import { toast } from '../../stores/useUIStore';

const SettingsForm = ({ initial }) => {
  const reloadRules = useCartStore((s) => s.reloadRules);
  const num = (label) => (v) => (v === '' || Number(v) < 0 || Number.isNaN(Number(v)) ? `${label} must be zero or more` : '');
  const { values, errors, handleChange, setValue, handleSubmit, submitting, formError } = useForm(
    initial,
    {
      storeName: validators.required('Store name'),
      supportEmail: validators.email,
      supportPhone: validators.required('Support phone'),
      deliveryCharge: num('Delivery charge'),
      freeDeliveryAbove: num('Free delivery limit'),
      lowStockThreshold: num('Low-stock threshold'),
      codLimit: num('COD limit'),
    },
    async (v) => {
      await adminService.saveSettings({ ...v, deliveryCharge: Number(v.deliveryCharge), freeDeliveryAbove: Number(v.freeDeliveryAbove), lowStockThreshold: Number(v.lowStockThreshold), codLimit: Number(v.codLimit) });
      reloadRules();
      toast.success('Settings saved');
    },
  );
  const field = (name, label, extra = {}) => <FormField label={label} name={name} value={values[name]} onChange={handleChange} error={errors[name]} {...extra} />;
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormAlert>{formError}</FormAlert>
      <section className="card p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-extrabold">Store details</h2>
        <div className="grid gap-4 sm:grid-cols-2">{field('storeName', 'Store name')}{field('supportEmail', 'Support email', { type: 'email' })}{field('supportPhone', 'Support phone')}</div>
      </section>
      <section className="card p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-extrabold">Delivery and payments</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('deliveryCharge', 'Delivery charge (₹)', { type: 'number', min: 0 })}
          {field('freeDeliveryAbove', 'Free delivery above (₹)', { type: 'number', min: 0 })}
          {field('codLimit', 'Maximum Cash on Delivery order (₹)', { type: 'number', min: 0 })}
          {field('lowStockThreshold', 'Low-stock alert at (units)', { type: 'number', min: 0 })}
        </div>
        <div className="mt-4 max-w-xs"><Toggle label="Enable Cash on Delivery" checked={values.codEnabled} onChange={(v) => setValue('codEnabled', v)} /></div>
      </section>
      <div className="flex justify-end"><Button type="submit" loading={submitting}>Save settings</Button></div>
    </form>
  );
};

const AdminSettingsPage = () => {
  useDocumentTitle('Settings | Admin');
  const { data, loading } = useAsync(() => adminService.getSettings(), []);
  const [confirm, setConfirm] = useState(false);

  const reset = async () => {
    await adminService.resetDemoData();
    window.location.assign('/admin/login');
  };

  if (loading) return <PageLoader />;
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" subtitle="Store-wide options used by the cart, checkout and inventory." />
      <SettingsForm initial={data} />
      <section className="card mt-4 flex flex-wrap items-center justify-between gap-3 border-red-200 p-4 sm:p-6">
        <div><h2 className="text-lg font-extrabold">Reset demo data</h2><p className="text-sm text-gray-600">Restores all products, orders and customers to the original sample data and signs you out.</p></div>
        <Button variant="danger" onClick={() => setConfirm(true)}><RotateCcw size={16} /> Reset</Button>
      </section>
      <ConfirmDialog open={confirm} danger title="Reset all demo data?" message="Every change made in this browser (products, orders, carts, accounts) will be lost." confirmLabel="Reset everything" onConfirm={reset} onClose={() => setConfirm(false)} />
    </div>
  );
};

export default AdminSettingsPage;
