import { useState } from 'react';
import { ImageOff } from 'lucide-react';

// Shows a product photo. If the image cannot load (offline, bad URL) a neutral placeholder is shown.
export const ProductImage = ({ src, alt, className = '', ...rest }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 text-gray-400 ${className}`} role="img" aria-label={alt}>
        <ImageOff size={28} />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} {...rest} />;
};
