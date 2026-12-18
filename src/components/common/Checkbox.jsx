export const Checkbox = ({ label, count, className = '', ...rest }) => (
  <label className={`flex cursor-pointer items-center gap-2 py-1 text-sm text-gray-800 ${className}`}>
    <input type="checkbox" className="h-4 w-4 rounded border-gray-300 accent-brand" {...rest} />
    <span className="flex-1">{label}</span>
    {count !== undefined && <span className="text-xs text-gray-400">{count}</span>}
  </label>
);

export const Toggle = ({ checked, onChange, label }) => (
  <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
    <span>{label}</span>
    <span className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${checked ? 'bg-brand' : 'bg-gray-300'}`}>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </span>
  </label>
);
