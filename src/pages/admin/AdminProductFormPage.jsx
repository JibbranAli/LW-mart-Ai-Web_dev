import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Plus, Trash2, Star, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { categoryService } from '../../services/categoryService';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, FormAlert } from '../../components/common/FormField';
import { Toggle } from '../../components/common/Checkbox';
import { Button } from '../../components/common/Button';
import { ProductImage } from '../../components/common/ProductImage';
import { EmptyState } from '../../components/common/EmptyState';
import { PageLoader } from '../../components/common/Spinner';
import { getFilterGroup } from '../../config/filterConfig';
import { fileToDataUrl } from '../../utils/image';
import { slugify } from '../../utils/format';
import { toast } from '../../stores/useUIStore';

const BLANK = {
  name: '', slug: '', brand: '', parentId: '', categoryId: '', description: '', mrp: '', price: '',
  attributes: {}, variants: [{ color: '', size: '', stock: 0 }], specs: [{ key: '', value: '' }], images: [], featured: false, active: true,
};

const Section = ({ title, hint, children }) => (
  <section className="card p-4 sm:p-6"><h2 className="text-lg font-extrabold">{title}</h2>{hint && <p className="mb-4 text-xs text-gray-500">{hint}</p>}<div className={hint ? '' : 'mt-4'}>{children}</div></section>
);

const AdminProductFormPage = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const fileInput = useRef(null);
  useDocumentTitle(isEdit ? 'Edit product | Admin' : 'New product | Admin');

  const categories = useAsync(() => categoryService.getAll({ includeInactive: true }), []);
  const existing = useAsync(() => (isEdit ? adminService.getProduct(id) : Promise.resolve(null)), [id]);

  const [form, setForm] = useState(BLANK);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  // Fill the form when editing.
  useEffect(() => {
    const p = existing.data;
    if (!p || !categories.data) return;
    const cat = categories.data.find((c) => c.id === p.categoryId);
    setForm({
      name: p.name, slug: p.slug, brand: p.brand, parentId: cat?.parentId || p.categoryId, categoryId: p.categoryId,
      description: p.description, mrp: p.mrp, price: p.price, attributes: { ...p.attributes },
      variants: p.variants.map((v) => ({ ...v })),
      specs: Object.entries(p.specifications).map(([key, value]) => ({ key, value })),
      images: [...p.images], featured: p.featured, active: p.active,
    });
    setSlugTouched(true);
  }, [existing.data, categories.data]);

  const all = categories.data || [];
  const topLevel = all.filter((c) => !c.parentId);
  const children = all.filter((c) => c.parentId === form.parentId);
  const topCategory = all.find((c) => c.id === form.parentId);
  const group = getFilterGroup(topCategory?.filterGroup);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const clearError = (k) => setErrors((e) => ({ ...e, [k]: '' }));

  const onName = (name) => set({ name, ...(slugTouched ? {} : { slug: slugify(name) }) });
  const onParent = (parentId) => {
    const kids = all.filter((c) => c.parentId === parentId);
    set({ parentId, categoryId: kids.length ? '' : parentId, attributes: {} });
    clearError('categoryId');
  };

  const updateRow = (field, index, patch) => set({ [field]: form[field].map((r, i) => (i === index ? { ...r, ...patch } : r)) });
  const removeRow = (field, index) => set({ [field]: form[field].filter((_, i) => i !== index) });

  const addFiles = async (files) => {
    setUploading(true);
    try {
      const urls = [];
      for (const file of files) urls.push(await fileToDataUrl(file));
      set({ images: [...form.images, ...urls] });
      clearError('images');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const addUrl = () => {
    if (!/^https?:\/\/\S+$/i.test(imageUrl.trim())) return toast.error('Enter a valid image URL starting with http:// or https://');
    set({ images: [...form.images, imageUrl.trim()] });
    setImageUrl('');
    clearError('images');
  };

  const makePrimary = (i) => set({ images: [form.images[i], ...form.images.filter((_, k) => k !== i)] });

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 3) e.name = 'Enter the product name (at least 3 characters)';
    if (!form.slug.trim()) e.slug = 'Slug is required';
    if (!form.brand.trim()) e.brand = 'Brand is required';
    if (!form.categoryId) e.categoryId = 'Select a category and subcategory';
    if (form.description.trim().length < 20) e.description = 'Write a description of at least 20 characters';
    const mrp = Number(form.mrp);
    const price = Number(form.price);
    if (!(mrp > 0)) e.mrp = 'Enter the original price';
    if (!(price > 0)) e.price = 'Enter the selling price';
    else if (price > mrp) e.price = 'Selling price cannot exceed the original price';
    if (!form.variants.length) e.variants = 'Add at least one variant';
    else if (form.variants.some((v) => !(Number(v.stock) >= 0) || !Number.isInteger(Number(v.stock)))) e.variants = 'Stock must be a whole number, zero or more';
    else if (new Set(form.variants.map((v) => `${v.color.trim().toLowerCase()}|${v.size.trim().toLowerCase()}`)).size !== form.variants.length) e.variants = 'Two variants have the same colour and size';
    const keys = form.specs.map((s) => s.key.trim().toLowerCase()).filter(Boolean);
    if (new Set(keys).size !== keys.length) e.specs = 'Specification names must be unique';
    if (!form.images.length) e.images = 'Add at least one product image';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setFormError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError('Please fix the highlighted fields and try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        specifications: Object.fromEntries(form.specs.filter((s) => s.key.trim() && s.value.trim()).map((s) => [s.key.trim(), s.value.trim()])),
      };
      if (isEdit) await adminService.updateProduct(id, payload);
      else await adminService.createProduct(payload);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) {
      setFormError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setSaving(false);
    }
  };

  if (categories.loading || existing.loading) return <PageLoader />;
  if (isEdit && !existing.data) return <EmptyState title="Product not found" message="This product no longer exists." actionLabel="Back to products" actionTo="/admin/products" />;

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-5xl space-y-4">
      <PageHeader title={isEdit ? 'Edit product' : 'Add new product'} subtitle={isEdit ? form.name : 'Fill in the details to publish a product.'} actions={<Link to="/admin/products" className="btn-outline">Cancel</Link>} />
      <FormAlert>{formError}</FormAlert>

      <Section title="Basic information">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField className="sm:col-span-2" label="Product name" required value={form.name} onChange={(e) => { onName(e.target.value); clearError('name'); }} error={errors.name} />
          <FormField label="Product slug" required value={form.slug} onChange={(e) => { setSlugTouched(true); set({ slug: slugify(e.target.value) }); clearError('slug'); }} error={errors.slug} hint={`Store URL: /product/${form.slug || '...'}`} />
          <FormField label="Brand" required value={form.brand} onChange={(e) => { set({ brand: e.target.value }); clearError('brand'); }} error={errors.brand} />
          <FormField label="Category" as="select" required value={form.parentId} onChange={(e) => onParent(e.target.value)}>
            <option value="">Select category</option>
            {topLevel.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </FormField>
          <FormField label="Subcategory" as="select" required={children.length > 0} disabled={children.length === 0} value={children.length ? form.categoryId : ''} onChange={(e) => { set({ categoryId: e.target.value }); clearError('categoryId'); }} error={errors.categoryId} hint={form.parentId && children.length === 0 ? 'This category has no subcategories' : undefined}>
            <option value="">{children.length ? 'Select subcategory' : 'Not applicable'}</option>
            {children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </FormField>
          <FormField className="sm:col-span-2" label="Description" as="textarea" required value={form.description} onChange={(e) => { set({ description: e.target.value }); clearError('description'); }} error={errors.description} />
        </div>
      </Section>

      <Section title="Pricing (INR)">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Original price (MRP)" type="number" min="0" required value={form.mrp} onChange={(e) => { set({ mrp: e.target.value }); clearError('mrp'); }} error={errors.mrp} />
          <FormField label="Selling price" type="number" min="0" required value={form.price} onChange={(e) => { set({ price: e.target.value }); clearError('price'); }} error={errors.price} hint={Number(form.mrp) > Number(form.price) && Number(form.price) > 0 ? `Discount: ${Math.round(((form.mrp - form.price) / form.mrp) * 100)}%` : undefined} />
        </div>
      </Section>

      {group.fields.length > 0 && (
        <Section title="Product attributes" hint="These values power the storefront filters.">
          <div className="grid gap-4 sm:grid-cols-2">
            {group.fields.map((f) => (
              <FormField key={f.key} label={f.label} as={f.options ? 'select' : 'input'} placeholder={f.placeholder} value={form.attributes[f.key] || ''} onChange={(e) => set({ attributes: { ...form.attributes, [f.key]: e.target.value } })}>
                {f.options && <><option value="">Select</option>{f.options.map((o) => <option key={o}>{o}</option>)}</>}
              </FormField>
            ))}
          </div>
        </Section>
      )}

      <Section title="Variants and stock" hint={`Each row is a purchasable option. Colour and ${group.sizeLabel.toLowerCase()} are shown to customers.`}>
        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_1fr_110px_40px] gap-2 text-xs font-semibold text-gray-500 sm:grid"><span>Colour</span><span>{group.sizeLabel}</span><span>Stock</span><span /></div>
          {form.variants.map((v, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_90px_40px] gap-2 sm:grid-cols-[1fr_1fr_110px_40px]">
              <input className="input" aria-label={`Variant ${i + 1} colour`} placeholder="Colour" value={v.color} onChange={(e) => updateRow('variants', i, { color: e.target.value })} />
              <input className="input" aria-label={`Variant ${i + 1} ${group.sizeLabel}`} placeholder={group.sizeLabel} value={v.size} onChange={(e) => updateRow('variants', i, { size: e.target.value })} />
              <input className="input" type="number" min="0" aria-label={`Variant ${i + 1} stock`} value={v.stock} onChange={(e) => updateRow('variants', i, { stock: e.target.value })} />
              <button type="button" onClick={() => removeRow('variants', i)} disabled={form.variants.length === 1} className="rounded p-2 text-red-600 hover:bg-red-50 disabled:opacity-30" aria-label={`Remove variant ${i + 1}`}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        {errors.variants && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{errors.variants}</p>}
        <button type="button" className="btn-outline btn-sm mt-3" onClick={() => set({ variants: [...form.variants, { color: '', size: '', stock: 0 }] })}><Plus size={14} /> Add variant</button>
      </Section>

      <Section title="Specifications" hint="Shown in the technical specifications table.">
        <div className="space-y-2">
          {form.specs.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.4fr_40px] gap-2">
              <input className="input" aria-label={`Specification ${i + 1} name`} placeholder="e.g. Display" value={s.key} onChange={(e) => updateRow('specs', i, { key: e.target.value })} />
              <input className="input" aria-label={`Specification ${i + 1} value`} placeholder="e.g. 6.7 inch AMOLED" value={s.value} onChange={(e) => updateRow('specs', i, { value: e.target.value })} />
              <button type="button" onClick={() => removeRow('specs', i)} className="rounded p-2 text-red-600 hover:bg-red-50" aria-label={`Remove specification ${i + 1}`}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        {errors.specs && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{errors.specs}</p>}
        <button type="button" className="btn-outline btn-sm mt-3" onClick={() => set({ specs: [...form.specs, { key: '', value: '' }] })}><Plus size={14} /> Add specification</button>
      </Section>

      <Section title="Product images" hint="The first image is the main image. Uploaded files are resized and stored in your browser (demo only).">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {form.images.map((src, i) => (
            <div key={src.slice(-40) + i} className="relative overflow-hidden rounded-lg border bg-gray-50">
              <ProductImage src={src} alt={`Product image ${i + 1}`} className="aspect-square w-full object-cover" />
              {i === 0 && <span className="absolute left-1 top-1 rounded bg-brand px-1.5 py-0.5 text-[10px] font-bold">MAIN</span>}
              <button type="button" onClick={() => set({ images: form.images.filter((_, k) => k !== i) })} className="absolute right-1 top-1 rounded-full bg-white p-1 shadow" aria-label={`Remove image ${i + 1}`}><X size={14} /></button>
              {i > 0 && <button type="button" onClick={() => makePrimary(i)} className="absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 rounded bg-white/90 py-1 text-[11px] font-semibold"><Star size={11} /> Make main</button>}
            </div>
          ))}
          <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-sm text-gray-500 hover:border-brand hover:text-brand-dark">
            <ImagePlus size={24} /> {uploading ? 'Processing...' : 'Upload images'}
          </button>
        </div>
        <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles([...e.target.files])} aria-label="Upload product images" />
        <div className="mt-3 flex gap-2">
          <input className="input" placeholder="Or paste an image URL" aria-label="Image URL" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())} />
          <button type="button" className="btn-outline shrink-0" onClick={addUrl}>Add URL</button>
        </div>
        {errors.images && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{errors.images}</p>}
      </Section>

      <Section title="Visibility">
        <div className="max-w-sm space-y-3">
          <Toggle label="Active (visible in the store)" checked={form.active} onChange={(v) => set({ active: v })} />
          <Toggle label="Featured product" checked={form.featured} onChange={(v) => set({ featured: v })} />
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Link to="/admin/products" className="btn-outline">Cancel</Link>
        <Button type="submit" loading={saving}>{isEdit ? 'Save changes' : 'Create product'}</Button>
      </div>
    </form>
  );
};

export default AdminProductFormPage;
