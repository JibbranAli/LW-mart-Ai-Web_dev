import { useEffect } from 'react';

export const useClickOutside = (ref, handler, active = true) => {
  useEffect(() => {
    if (!active) return undefined;
    const listener = (e) => ref.current && !ref.current.contains(e.target) && handler();
    document.addEventListener('mousedown', listener);
    return () => document.removeEventListener('mousedown', listener);
  }, [ref, handler, active]);
};
