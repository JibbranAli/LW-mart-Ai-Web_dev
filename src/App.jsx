import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { Toaster } from './components/common/Toaster';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PageLoader } from './components/common/Spinner';
import { useAuthStore } from './stores/useAuthStore';
import { useCartStore } from './stores/useCartStore';
import { useWishlistStore } from './stores/useWishlistStore';

const App = () => {
  const [ready, setReady] = useState(false);

  // Restore the session, cart and wishlist before the first screen is shown.
  useEffect(() => {
    Promise.all([useAuthStore.getState().init(), useCartStore.getState().init(), useWishlistStore.getState().init()])
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        {ready ? <AppRoutes /> : <PageLoader />}
        <Toaster />
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
