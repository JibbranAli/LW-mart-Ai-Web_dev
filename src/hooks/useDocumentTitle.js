import { useEffect } from 'react';

export const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | LW Mart` : 'LW Mart | Everything You Need. All in One Place.';
  }, [title]);
};
