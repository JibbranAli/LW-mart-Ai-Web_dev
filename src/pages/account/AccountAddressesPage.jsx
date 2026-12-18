import { useState } from 'react';
import { MapPinned, Plus } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { customerService } from '../../services/customerService';
import { AddressForm, AddressText } from '../../components/account/AddressForm';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';
import { toast } from '../../stores/useUIStore';

const AccountAddressesPage = () => {
  useDocumentTitle('Saved addresses');
  const user = useAuthStore((s) => s.user);
  const { data, loading, reload } = useAsync(() => customerService.getAddresses(user.id), [user.id]);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, address = edit
  const [removing, setRemoving] = useState(null);

  const save = async (values) => {
    const { saveToBook, ...address } = values;
    await customerService.saveAddress(user.id, address);
    toast.success(editing?.id ? 'Address updated' : 'Address added');
    setEditing(null);
    reload();
  };

  const remove = async () => {
    await customerService.removeAddress(user.id, removing.id);
    toast.success('Address removed');
    setRemoving(null);
    reload();
  };

  const makeDefault = async (id) => {
    await customerService.setDefaultAddress(user.id, id);
    toast.success('Default address updated');
    reload();
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Saved addresses</h1>
        <button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> Add address</button>
      </div>
      {loading ? <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div> : data.length === 0 ? (
        <EmptyState icon={MapPinned} title="No saved addresses" message="Add an address to check out faster." actionLabel="Add your first address" onAction={() => setEditing({})} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.map((a) => (
            <li key={a.id} className={`card p-4 ${a.isDefault ? 'border-brand ring-1 ring-brand' : ''}`}>
              <div className="mb-2 flex items-center gap-2">
                <span className="rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold">{a.label}</span>
                {a.isDefault && <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-navy-900">Default</span>}
              </div>
              <AddressText a={a} />
              <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
                <button className="link" onClick={() => setEditing(a)}>Edit</button>
                <button className="text-red-600 hover:underline" onClick={() => setRemoving(a)}>Remove</button>
                {!a.isDefault && <button className="link" onClick={() => makeDefault(a.id)}>Set as default</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit address' : 'Add a new address'} size="lg">
        {editing && <AddressForm initial={editing.id ? editing : { name: user.name, phone: user.phone || '' }} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog open={!!removing} danger title="Remove address?" message="This address will be deleted from your account." confirmLabel="Remove" onConfirm={remove} onClose={() => setRemoving(null)} />
    </div>
  );
};

export default AccountAddressesPage;
