import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { useForm } from '../../hooks/useForm';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Button } from '../../components/common/Button';
import { GoogleButton } from './GoogleButton';
import { safeRedirect } from '../../routes/guards';
import { validators } from '../../utils/validators';
import { toast } from '../../stores/useUIStore';

const RegisterPage = () => {
  useDocumentTitle('Create account');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const register = useAuthStore((s) => s.register);
  const redirect = safeRedirect(params.get('redirect'), '/account');

  const done = (user) => {
    toast.success(`Welcome to LW Mart, ${user.name.split(' ')[0]}`);
    navigate(redirect, { replace: true });
  };

  const rules = {
    name: (v) => (v.trim().length < 2 ? 'Enter your full name' : ''),
    email: validators.email,
    phone: validators.phone,
    password: validators.password,
    confirm: (v, all) => (v !== all.password ? 'Passwords do not match' : ''),
    terms: (v) => (v ? '' : 'Please accept the terms to continue'),
  };
  const { values, errors, handleChange, handleSubmit, submitting, formError, setFormError } = useForm(
    { name: '', email: '', phone: '', password: '', confirm: '', terms: false },
    rules,
    async (v) => done(await register(v)),
  );

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Create your account</h1>
      <p className="mt-1 text-sm text-gray-600">Track orders, save addresses and checkout faster.</p>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <FormAlert>{formError}</FormAlert>
        <FormField label="Full name" name="name" autoComplete="name" value={values.name} onChange={handleChange} error={errors.name} />
        <FormField label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} error={errors.email} />
        <FormField label="Mobile number" name="phone" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel" value={values.phone} onChange={handleChange} error={errors.phone} hint="10-digit Indian mobile number" />
        <FormField label="Password" name="password" type="password" autoComplete="new-password" value={values.password} onChange={handleChange} error={errors.password} hint="At least 8 characters with letters and numbers" />
        <FormField label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={values.confirm} onChange={handleChange} error={errors.confirm} />
        <div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="terms" checked={values.terms} onChange={handleChange} className="mt-0.5 h-4 w-4 accent-brand" /> I agree to the LW Mart terms of use and privacy policy.</label>
          {errors.terms && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{errors.terms}</p>}
        </div>
        <Button type="submit" loading={submitting} className="w-full !py-3">Create account</Button>
      </form>
      <div className="my-4 flex items-center gap-3 text-xs text-gray-400"><span className="h-px flex-1 bg-gray-200" /> OR <span className="h-px flex-1 bg-gray-200" /></div>
      <GoogleButton onSuccess={done} onError={setFormError} />
      <p className="mt-5 text-center text-sm">Already have an account? <Link to="/login" className="link font-semibold">Sign in</Link></p>
    </div>
  );
};

export default RegisterPage;
