import { env } from '../config/env';
import { categoryService as liveCategoryService } from './supabase/categoryService';
import { categoriesSeed } from '../mockData/categories';
import { storageService } from './storageService';
import { delay } from '../utils/delay';
import { slugify, uid } from '../utils/format';

const load = () => storageService.collection('categories', categoriesSeed);
const save = (list) => storageService.saveCollection('categories', list);

// Subcategories inherit the filter group from their parent.
const withGroup = (list, cat) => {
  let current = cat;
  while (current && !current.filterGroup) current = list.find((c) => c.id === current.parentId);
  return { ...cat, filterGroup: current?.filterGroup || null };
};

const resolveAll = () => {
  const list = load();
  return list.map((c) => withGroup(list, c)).sort((a, b) => a.order - b.order);
};

// Returns the category with all descendant ids (used for listing products of a parent category).
export const collectIds = (list, id) => {
  const ids = [id];
  list.filter((c) => c.parentId === id).forEach((c) => ids.push(...collectIds(list, c.id)));
  return ids;
};

const mockCategoryService = {
  async getAll({ includeInactive = false } = {}) {
    await delay(120);
    return resolveAll().filter((c) => includeInactive || c.active);
  },

  // Nested tree: [{...category, children: [...]}]
  async getTree({ includeInactive = false } = {}) {
    const all = await this.getAll({ includeInactive });
    const build = (parentId) => all.filter((c) => c.parentId === parentId).map((c) => ({ ...c, children: build(c.id) }));
    return build(null);
  },

  async getBySlug(slug) {
    await delay(80);
    return resolveAll().find((c) => c.slug === slug) || null;
  },

  async getBreadcrumb(slug) {
    const all = resolveAll();
    const trail = [];
    let current = all.find((c) => c.slug === slug);
    while (current) {
      trail.unshift({ name: current.name, slug: current.slug });
      current = all.find((c) => c.id === current.parentId);
    }
    return trail;
  },

  async create(data) {
    await delay(200);
    const list = load();
    const slug = slugify(data.slug || data.name);
    if (list.some((c) => c.slug === slug)) throw new Error('A category with this slug already exists');
    const siblings = list.filter((c) => c.parentId === (data.parentId || null));
    const cat = {
      id: uid('cat'), slug, name: data.name.trim(), parentId: data.parentId || null,
      filterGroup: data.parentId ? null : data.filterGroup || null,
      icon: 'Tag', image: data.image || '', description: data.description || '', active: true, order: siblings.length + 1,
    };
    save([...list, cat]);
    return cat;
  },

  async update(id, data) {
    await delay(200);
    const list = load();
    const slug = data.slug ? slugify(data.slug) : null;
    if (slug && list.some((c) => c.slug === slug && c.id !== id)) throw new Error('A category with this slug already exists');
    const next = list.map((c) => (c.id === id ? { ...c, ...data, ...(slug ? { slug } : {}) } : c));
    save(next);
    return next.find((c) => c.id === id);
  },

  async remove(id, productCount = 0) {
    await delay(200);
    const list = load();
    if (list.some((c) => c.parentId === id)) throw new Error('Remove or move its subcategories first');
    if (productCount > 0) throw new Error(`${productCount} product(s) still use this category`);
    save(list.filter((c) => c.id !== id));
    return true;
  },
};

// Real Supabase backend unless VITE_USE_MOCK=true (see INTEGRATION_GUIDE.md).
export const categoryService = env.useMock ? mockCategoryService : liveCategoryService;
