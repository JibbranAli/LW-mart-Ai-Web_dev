import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useUIStore } from '../../stores/useUIStore';

const STYLES = {
  success: { icon: CheckCircle2, cls: 'border-green-500 text-green-700' },
  error: { icon: AlertCircle, cls: 'border-red-500 text-red-700' },
  info: { icon: Info, cls: 'border-sky-500 text-sky-700' },
};

export const Toaster = () => {
  const toasts = useUIStore((s) => s.toasts);
  const dismiss = useUIStore((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-4 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end" aria-live="polite">
      {toasts.map((t) => {
        const { icon: Icon, cls } = STYLES[t.type];
        return (
          <div key={t.id} className={`pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-lg border-l-4 bg-white px-3 py-3 text-sm shadow-lg animate-fade-in ${cls}`}>
            <Icon size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-ink">{t.message}</p>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="text-gray-400 hover:text-gray-700">
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
