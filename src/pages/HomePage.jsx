import { HeroBanner } from '../components/home/HeroBanner';
import { CategoryTiles } from '../components/home/CategoryTiles';
import { PromoBanners } from '../components/home/PromoBanners';
import { ProductSection } from '../components/product/ProductSection';
import { ErrorState } from '../components/common/EmptyState';
import { useAsync } from '../hooks/useAsync';
import { useCategories } from '../hooks/useCategories';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { productService } from '../services/productService';

const HomePage = () => {
  useDocumentTitle('');
  const tree = useCategories();
  const { data, loading, error, reload } = useAsync(() => productService.getHomeSections(), []);
  if (error) return <div className="container-page py-8"><ErrorState message={error.message} onRetry={reload} /></div>;
  const s = data || {};

  return (
    <div className="container-page space-y-4 py-4">
      <HeroBanner />
      <CategoryTiles tree={tree} />
      <ProductSection title="Today's Deals" subtitle="Biggest discounts right now" products={s.deals} loading={loading} viewAllTo="/products?sort=discount&discount=20" />
      <ProductSection title="Trending Smartphones" products={s.smartphones} loading={loading} viewAllTo="/category/mobile-phones" />
      <PromoBanners />
      <ProductSection title="Featured Laptops" subtitle="Top rated by customers" products={s.laptops} loading={loading} viewAllTo="/category/laptops" />
      <ProductSection title="Men's Fashion" products={s.mens} loading={loading} viewAllTo="/category/mens-clothing" />
      <ProductSection title="Women's Fashion" products={s.womens} loading={loading} viewAllTo="/category/womens-clothing" />
      <ProductSection title="Best Selling Products" products={s.bestSellers} loading={loading} viewAllTo="/products?sort=popularity" />
      <ProductSection title="Recommended for You" subtitle="Highly rated picks" products={s.recommended} loading={loading} viewAllTo="/products?sort=rating" />
    </div>
  );
};

export default HomePage;
