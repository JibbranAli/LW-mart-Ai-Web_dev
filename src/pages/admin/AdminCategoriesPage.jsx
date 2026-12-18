import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { categoryService } from '../../services/categoryService';
import { adminService } from '../../services/adminService';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Toggle } from '../../components/common/Checkbox';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AdminTable } from '../../components/admin/Toolbar';
import { TableSkeleton } from '../../components/common/Skeleton';
import { FILTER_GROUPS } from '../../config/filterConfig';
import { slugify } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const GROUP_LABELS = { mobile: 'Mobile phones', laptop: 'Laptops', clothing: 'Clothing' };

const CategoryForm = ({ category, categories, onSaved, onCancel }) => {
  const isEdit = !!category?.id;
  const { values, errors, handleChange, setValue, handleSubmit, submitting, formError } = useForm(
    { name: category?.name || '', slug: category?.slug || '', parentId: category?.parentId || '', filterGroup: category?.filterGroup || '', description: category?.description || '', active: category?.active ?? true },
    { name: (v) => (v.trim().length < 2 ? 'Enter the category name' : ''), slug: (v, all) => (slugify(v || all.name) ? '' : 'Slug is required') },
    async (v) => {
      const data = { ...v, slug: slugify(v.slug || v.name), parentId: v.parentId || null, filterGroup: v.parentId ? null : v.filterGroup || null };
      if (isEdit) await categoryService.update(category.id, data);
      else await categoryService.create(data);
      toast.success(isEdit ? 'Category updated' : 'Category created');
      onSaved();
    },
  );
  const parents = categories.filter((c) => c.id !== category?.id && !c.parentId);
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormAlert>{formError}</FormAlert>
      <FormField label="Name" name="name" required value={values.name} onChange={(e) => { handleChange(e); if (!isEdit && slugify(values.name) === values.slug) setValue('slug', slugify(e.target.value)); }} error={errors.name} />
      <FormField label="Slug" name="slug" value={values.slug} onChange={handleChange} error={errors.slug} hint={`Store URL: /category/${slugify(values.slug || values.name) || '...'}`} />
      <FormField label="Parent category" name="parentId" as="select" value={values.parentId} onChange={handleChange} disabled={isEdit && categories.some((c) => c.parentId === category.id)}>
        <option value="">None (top-level)</option>
        {parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </FormField>
      {!values.parentId && (
        <FormField label="Filter set" name="filterGroup" as="select" value={values.filterGroup} onChange={handleChange} hint="Decides which product filters and attribute fields this category uses.">
          <option value="">Common filters only</option>
          {Object.keys(FILTER_GROUPS).map((g) => <option key={g} value={g}>{GROUP_LABELS[g] || g}</option>)}
        </FormField>
      )}
      <FormField label="Description" name="description" as="textarea" value={values.description} onChange={handleChange} />
      <Toggle label="Active (visible in the store)" checked={values.active} onChange={(v) => setValue('active', v)} />
      <div className="flex justify-end gap-2"><Button variant="outline" onClick={onCancel}>Cancel</Button><Button type="submit" loading={submitting}>{isEdit ? 'Save changes' : 'Create category'}</Button></div>
    </form>
  );
};

const AdminCategoriesPage = () => {
  useDocumentTitle('Categories | Admin');
  const { data, loading, reload } = useAsync(() => categoryService.getAll({ includeInactive: true }), []);
  const products = useAsync(() => adminService.listProducts({}), []);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState('');

  const all = data || [];
  const countFor = (id) => (products.data || []).filter((p) => p.categoryId === id).length;
  const rows = [];
  const walk = (parentId, depth) => all.filter((c) => (c.parentId || null) === parentId).forEach((c) => { rows.push({ ...c, depth }); walk(c.id, depth + 1); });
  walk(null, 0);

  const remove = async () => {
    try {
      await categoryService.remove(removing.id, countFor(removing.id));
      toast.success('Category removed');
      setRemoving(null);
      reload();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Categories" subtitle="Add categories and subcategories. They appear in the store menu automatically." actions={<button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> Add category</button>} />
      {loading ? <div className="card"><TableSkeleton rows={5} /></div> : (
        <AdminTable columns={['Category', 'Slug', 'Filter set', 'Products', 'Status', 'Actions']}>
          {rows.map((c) => (
            <tr key={c.id} className="hover:bg-gray-50">
              <td className="td font-semibold" style={{ paddingLeft: 16 + c.depth * 24 }}>{c.depth > 0 && <span className="mr-1 text-gray-400">↳</span>}{c.name}</td>
              <td className="td text-gray-600">{c.slug}</td>
              <td className="td">{GROUP_LABELS[c.filterGroup] || 'Common only'}</td>
              <td className="td">{countFor(c.id)}</td>
              <td className="td"><StatusBadge status={c.active ? 'Active' : 'Inactive'} /></td>
              <td className="td">
                <div className="flex gap-1">
                  <button onClick={() => setEditing(c)} className="rounded p-2 hover:bg-gray-100" aria-label={`Edit ${c.name}`}><Pencil size={16} /></button>
                  <button onClick={() => { setError(''); setRemoving(c); }} className="rounded p-2 text-red-600 hover:bg-red-50" aria-label={`Delete ${c.name}`}><Trash2 size={16} /></button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit category' : 'Add category'}>
        {editing && <CategoryForm category={editing.id ? editing : null} categories={all} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
      <ConfirmDialog open={!!removing} danger title="Delete category?" message={error || `"${removing?.name}" will be deleted. Categories that still have products or subcategories cannot be deleted.`} confirmLabel="Delete" onConfirm={remove} onClose={() => setRemoving(null)} />
    </div>
  );
};

export default AdminCategoriesPage;
