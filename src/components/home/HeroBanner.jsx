import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductImage } from '../common/ProductImage';

const u = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=75`;

const SLIDES = [
  { eyebrow: 'Smartphone Fest', title: 'Flagship phones.\nFresh prices.', text: 'Up to 25% off on iPhone, Galaxy, OnePlus and more. No-cost EMI on select models.', cta: 'Shop mobiles', to: '/category/mobile-phones', image: u('1511707171634-5f897ff02aa9'), bg: 'from-navy-900 via-navy-800 to-navy-700' },
  { eyebrow: 'Work. Create. Play.', title: 'Laptops that keep\nup with you.', text: 'From everyday ultrabooks to RTX gaming machines. Compare, filter and pick the right one.', cta: 'Explore laptops', to: '/category/laptops', image: u('1496181133206-80ce9b88a853'), bg: 'from-[#1b2a41] via-navy-800 to-[#324A5F]' },
  { eyebrow: 'New season', title: 'Style that fits\nevery occasion.', text: 'Shirts, kurtas, denim and festive wear from Levi\'s, Biba, Raymond and more. Flat 40-60% off.', cta: 'Shop fashion', to: '/category/clothing', image: u('1489987707025-afc232f7ea0f'), bg: 'from-[#3a1d0a] via-[#5a2d0c] to-[#7a3a0b]' },
];

export const HeroBanner = () => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, [paused]);

  const go = (d) => setIndex((i) => (i + d + SLIDES.length) % SLIDES.length);
  const slide = SLIDES[index];

  return (
    <section aria-roledescription="carousel" aria-label="Promotions" className="relative overflow-hidden rounded-xl" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div key={index} className={`relative grid min-h-[260px] items-center bg-gradient-to-r ${slide.bg} animate-fade-in md:min-h-[360px] md:grid-cols-2`}>
        <div className="relative z-10 p-6 sm:p-10 lg:p-14">
          <span className="inline-block rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wider text-navy-900">{slide.eyebrow}</span>
          <h2 className="mt-4 whitespace-pre-line text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">{slide.title}</h2>
          <p className="mt-3 max-w-md text-sm text-gray-200 sm:text-base">{slide.text}</p>
          <Link to={slide.to} className="btn-primary mt-6 !px-6 !py-3">{slide.cta}</Link>
        </div>
        <div className="absolute inset-y-0 right-0 w-full opacity-25 md:relative md:h-full md:w-auto md:opacity-100">
          <ProductImage src={slide.image} alt="" className="h-full w-full object-cover md:[mask-image:linear-gradient(to_right,transparent,black_35%)]" loading="eager" />
        </div>
      </div>
      <button onClick={() => go(-1)} aria-label="Previous slide" className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white sm:block"><ChevronLeft size={20} /></button>
      <button onClick={() => go(1)} aria-label="Next slide" className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white sm:block"><ChevronRight size={20} /></button>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        {SLIDES.map((_, i) => (
          <button key={i} onClick={() => setIndex(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === index} className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-brand' : 'w-2 bg-white/60'}`} />
        ))}
      </div>
    </section>
  );
};
