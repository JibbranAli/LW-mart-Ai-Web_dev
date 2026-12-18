import { Search } from 'lucide-react';

export const SearchInput = ({ value, onChange, placeholder = 'Search', className = '' }) => (
  <div className={`relative ${className}`}>
    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="input !pl-9" />
  </div>
);

export const AdminTable = ({ columns, children, empty }) => (
  <div className="card overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead className="border-b bg-gray-50"><tr>{columns.map((c) => <th key={c} scope="col" className="th">{c}</th>)}</tr></thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
    </div>
    {empty}
  </div>
);
