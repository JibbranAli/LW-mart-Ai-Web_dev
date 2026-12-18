// Categories from public.categories. Same functions and shapes as ../categoryService.js.
import { getSupabase, unwrap, toError } from './client';
import { mapCategory } from './mappers';
import { slugify } from '../../utils/format';

const sb = () => getSupabase();

// Subcategories inherit the filter group of their nearest ancestor.
const withGroup = (list, cat) => {
  let current = cat;
  let guard = 0;
  while (current && !current.filterGroup && guard++ < 20) current = list.find((c) => c.id === current.parentId);
  return { ...cat, filterGroup: current?.filterGroup || null };
};

const fetchAll = async () => {
  const rows = unwrap(await sb().from('categories').select('*').order('sort_order').order('name'));
  const list = rows.map(mapCategory);
  return list.map((c) => withGroup(list, c));
};

export const collectIds = (list, id) => {
  const ids = [id];
  list.filter((c) => c.parentId === id).forEach((c) => ids.push(...collectIds(list, c.id)));
  return ids;
};

const fieldsToRow = (data) => {
  const row = {};
  if (data.name !== undefined) row.name = String(data.name).trim();
  if (data.slug !== undefined) row.slug = slugify(data.slug);
  if (data.parentId !== undefined) row.parent_id = data.parentId || null;
  if (data.filterGroup !== undefined) row.filter_group = data.filterGroup || null;
  if (data.icon !== undefined) row.icon = data.icon || 'Tag';
  if (data.image !== undefined) row.image = data.image || '';
  if (data.description !== undefined) row.description = data.description || '';
  if (data.active !== undefined) row.active = !!data.active;
  if (data.order !== undefined) row.sort_order = Number(data.order) || 0;
  return row;
};

const slugTaken = (error) => error?.code === '23505' && /slug/.test(error.message || '');

export const categoryService = {
  // Customers only ever receive active categories (RLS). Admins get all when includeInactive is true.
  async getAll({ includeInactive = false } = {}) {
    const all = await fetchAll();
    return all.filter((c) => includeInactive || c.active);
  },

  async getTree({ includeInactive = false } = {}) {
    const all = await this.getAll({ includeInactive });
    const build = (parentId) => all.filter((c) => c.parentId === parentId).map((c) => ({ ...c, children: build(c.id) }));
    return build(null);
  },

  async getBySlug(slug) {
    return (await fetchAll()).find((c) => c.slug === slug) || null;
  },

  async getBreadcrumb(slug) {
    const all = await fetchAll();
    const trail = [];
    let current = all.find((c) => c.slug === slug);
    let guard = 0;
    while (current && guard++ < 20) {
      trail.unshift({ name: current.name, slug: current.slug });
      current = all.find((c) => c.id === current.parentId);
    }
    return trail;
  },

  async create(data) {
    const all = await fetchAll();
    const parentId = data.parentId || null;
    const row = {
      ...fieldsToRow({ ...data, slug: data.slug || data.name }),
      parent_id: parentId,
      filter_group: parentId ? null : data.filterGroup || null,
      active: data.active ?? true,
      sort_order: all.filter((c) => c.parentId === parentId).length + 1,
    };
    const { data: created, error } = await sb().from('categories').insert(row).select('*').single();
    if (slugTaken(error)) throw new Error('A category with this slug already exists');
    if (error) throw toError(error);
    return mapCategory(created);
  },

  async update(id, data) {
    const { data: updated, error } = await sb().from('categories').update(fieldsToRow(data)).eq('id', id).select('*').single();
    if (slugTaken(error)) throw new Error('A category with this slug already exists');
    if (error) throw toError(error);
    return mapCategory(updated);
  },

  async remove(id, productCount = 0) {
    const all = await fetchAll();
    if (all.some((c) => c.parentId === id)) throw new Error('Remove or move its subcategories first');
    if (productCount > 0) throw new Error(`${productCount} product(s) still use this category`);
    const { error } = await sb().from('categories').delete().eq('id', id);
    if (error?.code === '23503') throw new Error('Products or subcategories still use this category');
    if (error) throw toError(error);
    return true;
  },
};
