import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useForm } from '../../hooks/useForm';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { authService } from '../../services/authService';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Toggle } from '../../components/common/Checkbox';
import { Button } from '../../components/common/Button';
import { validators } from '../../utils/validators';
import { toast } from '../../stores/useUIStore';

const AccountSettingsPage = () => {
  useDocumentTitle('Account settings');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);

  const setPref = async (key, value) => {
    setUser(await authService.updatePreferences(user.id, { [key]: value }));
    toast.success('Preference saved');
  };

  const { values, errors, handleChange, handleSubmit, submitting, formError, setValues } = useForm(
    { currentPassword: '', newPassword: '', confirm: '' },
    {
      currentPassword: (v) => (v ? '' : 'Enter your current password'),
      newPassword: validators.password,
      confirm: (v, all) => (v !== all.newPassword ? 'Passwords do not match' : ''),
    },
    async (v) => {
      await authService.changePassword(user.id, v);
      setValues({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed');
    },
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Account settings</h1>
      <section className="card space-y-4 p-4 sm:p-6">
        <h2 className="text-lg font-extrabold">Notifications</h2>
        <Toggle label="Email me order updates" checked={user.prefs?.orderEmails !== false} onChange={(v) => setPref('orderEmails', v)} />
        <Toggle label="Send me offers and deals" checked={!!user.prefs?.offers} onChange={(v) => setPref('offers', v)} />
      </section>
      <section className="card p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-extrabold">Change password</h2>
        <form onSubmit={handleSubmit} className="max-w-md space-y-4" noValidate>
          <FormAlert>{formError}</FormAlert>
          <FormField label="Current password" name="currentPassword" type="password" autoComplete="current-password" value={values.currentPassword} onChange={handleChange} error={errors.currentPassword} />
          <FormField label="New password" name="newPassword" type="password" autoComplete="new-password" value={values.newPassword} onChange={handleChange} error={errors.newPassword} />
          <FormField label="Confirm new password" name="confirm" type="password" autoComplete="new-password" value={values.confirm} onChange={handleChange} error={errors.confirm} />
          <Button type="submit" loading={submitting}>Update password</Button>
        </form>
      </section>
      <section className="card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
        <div><h2 className="text-lg font-extrabold">Sign out</h2><p className="text-sm text-gray-600">Sign out of LW Mart on this device.</p></div>
        <Button variant="outline" onClick={async () => { await logout(); toast.info('You have been signed out'); navigate('/'); }}><LogOut size={16} /> Logout</Button>
      </section>
    </div>
  );
};

export default AccountSettingsPage;
