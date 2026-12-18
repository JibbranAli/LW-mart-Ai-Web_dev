import { Heart } from 'lucide-react';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { cartService } from '../services/cartService';
import { useWishlistStore } from '../stores/useWishlistStore';
import { ProductCard } from '../components/product/ProductCard';
import { ProductGridSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';

const WishlistPage = () => {
  useDocumentTitle('My Wishlist');
  const ids = useWishlistStore((s) => s.ids);
  const { data, loading } = useAsync(() => cartService.getWishlistProducts(), []);
  // Show items that are still wishlisted, so removing one updates the page instantly.
  const products = (data || []).filter((p) => ids.includes(p.id));

  return (
    <div className="container-page py-4">
      <h1 className="mb-4 text-2xl font-extrabold">My Wishlist <span className="text-base font-medium text-gray-500">({products.length})</span></h1>
      {loading ? <ProductGridSkeleton count={4} className="grid grid-cols-2 gap-3 md:grid-cols-4" /> : products.length === 0 ? (
        <EmptyState icon={Heart} title="Your wishlist is empty" message="Tap the heart on any product to save it here for later." actionLabel="Discover products" actionTo="/products" />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </div>
  );
};

export default WishlistPage;
