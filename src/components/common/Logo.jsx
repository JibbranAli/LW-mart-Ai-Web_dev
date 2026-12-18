import { Link } from 'react-router-dom';

// LW Mart mark: an orange shopping bag with a handle and the letters L and W cut into it.
export const LogoMark = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="LW Mart logo mark">
    <rect width="48" height="48" rx="12" fill="#232F3E" />
    <path d="M16 20v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" transform="translate(0 2)" />
    <path d="M10 21h28l-2 19a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="#FF9900" />
    <path d="M16 27v10h6M25 27l2 10 3-7 3 7 2-10" fill="none" stroke="#131921" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Logo = ({ variant = 'light', size = 40, showTagline = false, to = '/' }) => (
  <Link to={to} className="flex items-center gap-2.5" aria-label="LW Mart home">
    <LogoMark size={size} />
    <span className="leading-none">
      <span className={`block font-display text-xl font-extrabold tracking-tight ${variant === 'light' ? 'text-white' : 'text-navy-900'}`}>
        LW<span className="text-brand"> Mart</span>
      </span>
      {showTagline && (
        <span className={`mt-1 hidden text-[10px] font-medium uppercase tracking-wider sm:block ${variant === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>
          All in one place
        </span>
      )}
    </span>
  </Link>
);
