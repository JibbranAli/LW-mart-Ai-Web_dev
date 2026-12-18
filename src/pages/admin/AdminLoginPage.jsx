import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useForm } from '../../hooks/useForm';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { Logo } from '../../components/common/Logo';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Button } from '../../components/common/Button';
import { validators } from '../../utils/validators';
import { siteConfig } from '../../config/siteConfig';
import { toast } from '../../stores/useUIStore';

const AdminLoginPage = () => {
  useDocumentTitle('Admin sign in');
  const navigate = useNavigate();
  const { state } = useLocation();
  const user = useAuthStore((s) => s.user);
  const adminLogin = useAuthStore((s) => s.adminLogin);
  const { values, errors, handleChange, handleSubmit, submitting, formError, setValues } = useForm(
    { email: '', password: '' },
    { email: validators.email, password: (v) => (v ? '' : 'Password is required') },
    async (v) => {
      await adminLogin(v);
      toast.success('Welcome to the admin portal');
      navigate(state?.from?.startsWith('/admin') ? state.from : '/admin', { replace: true });
    },
  );

  if (user?.role === 'admin') return <Navigate to="/admin" replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo size={46} to="/" /></div>
        <div className="card p-6 sm:p-8">
          <div className="mb-1 flex items-center gap-2 text-brand-dark"><ShieldCheck size={20} /><span className="text-xs font-bold uppercase tracking-widest">Admin portal</span></div>
          <h1 className="text-2xl font-extrabold">Sign in to manage LW Mart</h1>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <FormAlert>{formError}</FormAlert>
            <FormField label="Admin email" name="email" type="email" autoComplete="username" value={values.email} onChange={handleChange} error={errors.email} />
            <FormField label="Password" name="password" type="password" autoComplete="current-password" value={values.password} onChange={handleChange} error={errors.password} />
            <Button type="submit" loading={submitting} className="w-full !py-3">Sign in</Button>
          </form>
          <div className="mt-5 rounded-lg bg-brand-soft p-3 text-xs text-gray-700">
            <p className="font-semibold">Demo admin</p>
            <p>{siteConfig.demoAdmin.email} / {siteConfig.demoAdmin.password}</p>
            <button type="button" className="mt-1 font-semibold text-sky-700 hover:underline" onClick={() => setValues({ email: siteConfig.demoAdmin.email, password: siteConfig.demoAdmin.password })}>Fill demo details</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
