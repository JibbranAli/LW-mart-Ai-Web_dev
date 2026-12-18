import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { productService } from '../../services/productService';
import { useDebounce } from '../../hooks/useDebounce';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useCategories } from '../../hooks/useCategories';
import { ProductImage } from '../common/ProductImage';
import { formatPrice } from '../../utils/format';

const flatten = (tree, depth = 0) => tree.flatMap((c) => [{ ...c, depth }, ...flatten(c.children, depth + 1)]);

export const SearchBar = () => {
  const navigate = useNavigate();
  const tree = useCategories();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState({ products: [], categories: [] });
  const [highlight, setHighlight] = useState(-1);
  const box = useRef(null);
  const debounced = useDebounce(q, 250);

  useClickOutside(box, () => setOpen(false), open);

  useEffect(() => {
    let live = true;
    productService.suggest(debounced, category || undefined).then((r) => live && (setResults(r), setHighlight(-1)));
    return () => {
      live = false;
    };
  }, [debounced, category]);

  const total = results.products.length;
  const show = open && q.trim().length >= 2;

  const submit = (e) => {
    e?.preventDefault();
    if (highlight >= 0 && results.products[highlight]) return goProduct(results.products[highlight]);
    if (!q.trim()) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(q.trim())}${category ? `&category=${category}` : ''}`);
  };

  const goProduct = (p) => {
    setOpen(false);
    setQ('');
    navigate(`/product/${p.slug}`);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(h + 1, total - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(h - 1, -1)); }
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={box} className="relative w-full">
      <form onSubmit={submit} role="search" className="flex overflow-hidden rounded-lg bg-white focus-within:ring-2 focus-within:ring-brand">
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Search category" className="hidden w-[130px] cursor-pointer border-r border-gray-300 bg-gray-100 px-2 text-xs text-gray-700 focus:outline-none sm:block">
          <option value="">All</option>
          {flatten(tree).map((c) => (
            <option key={c.id} value={c.slug}>{`${c.depth ? '\u00A0\u00A0' : ''}${c.name}`}</option>
          ))}
        </select>
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          type="search"
          placeholder="Search phones, laptops, clothing and more"
          aria-label="Search products"
          aria-autocomplete="list"
          className="min-w-0 flex-1 px-3 py-2.5 text-sm text-ink placeholder:text-gray-500 focus:outline-none"
        />
        <button type="submit" aria-label="Search" className="bg-brand px-4 text-navy-900 hover:bg-brand-dark">
          <Search size={20} />
        </button>
      </form>

      {show && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-lg border bg-white text-ink shadow-xl" role="listbox">
          {results.categories.map((c) => (
            <button key={c.slug} onClick={() => { setOpen(false); navigate(`/category/${c.slug}`); }} className="flex w-full items-center gap-2 border-b px-3 py-2 text-left text-sm hover:bg-gray-50">
              <Search size={14} className="text-gray-400" /> Browse <strong>{c.name}</strong>
            </button>
          ))}
          {results.products.map((p, i) => (
            <button key={p.id} role="option" aria-selected={i === highlight} onClick={() => goProduct(p)} className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-gray-50 ${i === highlight ? 'bg-gray-100' : ''}`}>
              <ProductImage src={p.image} alt="" className="h-10 w-10 rounded object-cover" />
              <span className="flex-1 truncate text-sm">{p.name}</span>
              <span className="text-xs font-semibold text-gray-600">{formatPrice(p.price)}</span>
            </button>
          ))}
          {total === 0 && results.categories.length === 0 && <p className="px-3 py-3 text-sm text-gray-600">No suggestions. Press Enter to search for "{q}".</p>}
          {total > 0 && (
            <button onClick={submit} className="w-full border-t bg-gray-50 px-3 py-2 text-left text-sm font-semibold text-sky-700 hover:underline">
              See all results for "{q}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};
