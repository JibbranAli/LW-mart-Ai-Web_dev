export const StatCard = ({ icon: Icon, label, value, tone = 'brand', hint }) => {
  const tones = { brand: 'bg-brand-soft text-brand-dark', green: 'bg-green-100 text-green-700', red: 'bg-red-100 text-red-700', blue: 'bg-sky-100 text-sky-700', purple: 'bg-purple-100 text-purple-700', navy: 'bg-navy-800 text-white' };
  return (
    <div className="card flex items-center gap-4 p-4">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={22} /></span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-gray-500">{label}</p>
        <p className="truncate text-2xl font-extrabold text-ink">{value}</p>
        {hint && <p className="truncate text-xs text-gray-500">{hint}</p>}
      </div>
    </div>
  );
};
