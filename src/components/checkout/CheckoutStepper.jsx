import { Check } from 'lucide-react';

export const CHECKOUT_STEPS = ['Customer', 'Shipping', 'Review', 'Payment', 'Confirmation'];

export const CheckoutStepper = ({ current }) => (
  <ol className="mb-5 flex items-center" aria-label="Checkout progress">
    {CHECKOUT_STEPS.map((label, i) => {
      const done = i < current;
      const active = i === current;
      return (
        <li key={label} className="flex flex-1 items-center last:flex-none" aria-current={active ? 'step' : undefined}>
          <span className="flex flex-col items-center gap-1">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${done ? 'bg-green-600 text-white' : active ? 'bg-brand text-navy-900' : 'bg-gray-200 text-gray-500'}`}>
              {done ? <Check size={16} /> : i + 1}
            </span>
            <span className={`hidden text-xs font-medium sm:block ${active ? 'text-ink' : 'text-gray-500'}`}>{label}</span>
          </span>
          {i < CHECKOUT_STEPS.length - 1 && <span className={`mx-2 mb-0 h-0.5 flex-1 sm:mb-5 ${done ? 'bg-green-600' : 'bg-gray-200'}`} />}
        </li>
      );
    })}
  </ol>
);
