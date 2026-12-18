import { useForm } from '../../hooks/useForm';
import { FormField, FormAlert } from '../common/FormField';
import { Button } from '../common/Button';
import { INDIAN_STATES } from '../../config/siteConfig';
import { validators } from '../../utils/validators';

const EMPTY = { label: 'Home', name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', isDefault: false };

const rules = {
  name: (v) => (v.trim().length < 2 ? 'Enter the recipient name' : ''),
  phone: validators.phone,
  line1: (v) => (v.trim().length < 5 ? 'Enter your house number and street' : ''),
  city: validators.required('City'),
  state: validators.required('State'),
  pincode: validators.pincode,
};

// Add / edit address form. onSubmit receives the cleaned values.
export const AddressForm = ({ initial, onSubmit, onCancel, submitLabel = 'Save address', showDefault = true, showSaveToBook = false }) => {
  const { values, errors, handleChange, handleSubmit, submitting, formError } = useForm({ ...EMPTY, saveToBook: true, ...initial }, rules, onSubmit);
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormAlert>{formError}</FormAlert>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" name="name" value={values.name} onChange={handleChange} error={errors.name} autoComplete="name" required />
        <FormField label="Mobile number" name="phone" type="tel" inputMode="numeric" maxLength={10} value={values.phone} onChange={handleChange} error={errors.phone} autoComplete="tel" required />
      </div>
      <FormField label="House no., building, street" name="line1" value={values.line1} onChange={handleChange} error={errors.line1} autoComplete="address-line1" required />
      <FormField label="Area, landmark (optional)" name="line2" value={values.line2} onChange={handleChange} autoComplete="address-line2" />
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="City" name="city" value={values.city} onChange={handleChange} error={errors.city} autoComplete="address-level2" required />
        <FormField label="State" name="state" as="select" value={values.state} onChange={handleChange} error={errors.state} required>
          <option value="">Select state</option>
          {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
        </FormField>
        <FormField label="PIN code" name="pincode" inputMode="numeric" maxLength={6} value={values.pincode} onChange={handleChange} error={errors.pincode} autoComplete="postal-code" required />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <FormField label="Address type" name="label" as="select" value={values.label} onChange={handleChange} className="w-40">
          <option>Home</option><option>Office</option><option>Other</option>
        </FormField>
        {showDefault && (
          <label className="mt-5 flex items-center gap-2 text-sm"><input type="checkbox" name="isDefault" checked={values.isDefault} onChange={handleChange} className="h-4 w-4 accent-brand" /> Make this my default address</label>
        )}
        {showSaveToBook && (
          <label className="mt-5 flex items-center gap-2 text-sm"><input type="checkbox" name="saveToBook" checked={values.saveToBook} onChange={handleChange} className="h-4 w-4 accent-brand" /> Save to my address book</label>
        )}
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" loading={submitting}>{submitLabel}</Button>
      </div>
    </form>
  );
};

export const AddressText = ({ a }) => (
  <address className="text-sm not-italic leading-relaxed text-gray-700">
    <strong className="text-ink">{a.name}</strong><br />
    {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
    {a.city}, {a.state} - {a.pincode}<br />
    Phone: {a.phone}
  </address>
);
