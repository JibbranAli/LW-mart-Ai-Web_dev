import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { authService } from '../../services/authService';
import { useForm } from '../../hooks/useForm';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Button } from '../../components/common/Button';
import { validators } from '../../utils/validators';

const ForgotPasswordPage = () => {
  useDocumentTitle('Reset password');
  const [sentTo, setSentTo] = useState('');
  const { values, errors, handleChange, handleSubmit, submitting, formError } = useForm({ email: '' }, { email: validators.email }, async (v) => {
    await authService.forgotPassword(v.email);
    setSentTo(v.email);
  });

  if (sentTo) {
    return (
      <div className="card p-6 text-center sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700"><MailCheck size={28} /></span>
        <h1 className="mt-4 text-xl font-extrabold">Check your email</h1>
        <p className="mt-2 text-sm text-gray-600">If an account exists for <strong>{sentTo}</strong>, we have sent a password reset link. (Simulated in this demo. No email is sent.)</p>
        <Link to="/login" className="btn-primary mt-5 w-full">Back to sign in</Link>
      </div>
    );
  }

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Forgot password</h1>
      <p className="mt-1 text-sm text-gray-600">Enter your email and we will send you a reset link.</p>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <FormAlert>{formError}</FormAlert>
        <FormField label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} error={errors.email} />
        <Button type="submit" loading={submitting} className="w-full !py-3">Send reset link</Button>
      </form>
      <p className="mt-5 text-center text-sm"><Link to="/login" className="link font-semibold">Back to sign in</Link></p>
    </div>
  );
};

export default ForgotPasswordPage;
