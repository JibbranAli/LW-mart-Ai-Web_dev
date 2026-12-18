import { useState } from 'react';
import { ProductImage } from '../common/ProductImage';

export const ImageGallery = ({ images, alt }) => {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <div className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible" role="tablist" aria-label="Product images">
        {images.map((src, i) => (
          <button
            key={src + i}
            role="tab"
            aria-selected={i === active}
            aria-label={`Show image ${i + 1}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
            className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${i === active ? 'border-brand' : 'border-gray-200 hover:border-gray-400'}`}
          >
            <ProductImage src={src} alt={`${alt} thumbnail ${i + 1}`} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-xl border bg-white"
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
      >
        <ProductImage
          src={images[active]}
          alt={alt}
          className="h-full w-full object-cover transition-transform duration-150"
          style={zoom ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          loading="eager"
        />
      </div>
    </div>
  );
};
