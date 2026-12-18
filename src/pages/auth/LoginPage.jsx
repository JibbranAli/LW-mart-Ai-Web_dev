import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useForm } from '../../hooks/useForm';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Button } from '../../components/common/Button';
import { GoogleButton } from './GoogleButton';
import { safeRedirect } from '../../routes/guards';
import { validators } from '../../utils/validators';
import { siteConfig } from '../../config/siteConfig';
import { toast } from '../../stores/useUIStore';

const LoginPage = () => {
  useDocumentTitle('Sign in');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const [show, setShow] = useState(false);
  const redirect = safeRedirect(params.get('redirect'), '/account');

  const done = (user) => {
    toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
    navigate(redirect, { replace: true });
  };

  const form = useForm({ email: '', password: '' }, { email: validators.email, password: (v) => (v ? '' : 'Password is required') }, async (v) => done(await login(v)));
  const { values, errors, handleChange, handleSubmit, submitting, formError, setFormError, setValues } = form;

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Sign in</h1>
      <p className="mt-1 text-sm text-gray-600">Welcome back. Enter your details to continue.</p>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <FormAlert>{formError}</FormAlert>
        <FormField label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} error={errors.email} />
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="login-password" className="label !mb-0">Password</label>
            <Link to="/forgot-password" className="link text-xs">Forgot password?</Link>
          </div>
          <div className="relative">
            <input id="login-password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" value={values.password} onChange={handleChange} aria-invalid={!!errors.password} className={`input pr-10 ${errors.password ? 'input-error' : ''}`} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {errors.password && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{errors.password}</p>}
        </div>
        <Button type="submit" loading={submitting} className="w-full !py-3">Sign in</Button>
      </form>
      <div className="my-4 flex items-center gap-3 text-xs text-gray-400"><span className="h-px flex-1 bg-gray-200" /> OR <span className="h-px flex-1 bg-gray-200" /></div>
      <GoogleButton onSuccess={done} onError={setFormError} />
      <div className="mt-5 rounded-lg bg-brand-soft p-3 text-xs text-gray-700">
        <p className="font-semibold">Demo account</p>
        <p>{siteConfig.demoCustomer.email} / {siteConfig.demoCustomer.password}</p>
        <button type="button" className="mt-1 font-semibold text-sky-700 hover:underline" onClick={() => setValues({ email: siteConfig.demoCustomer.email, password: siteConfig.demoCustomer.password })}>Fill demo details</button>
      </div>
      <p className="mt-5 text-center text-sm">New to LW Mart? <Link to={`/register${params.get('redirect') ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="link font-semibold">Create your account</Link></p>
    </div>
  );
};

export default LoginPage;
