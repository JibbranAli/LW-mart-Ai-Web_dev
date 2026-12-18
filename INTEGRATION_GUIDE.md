# LW Mart Integration Guide (frontend → real backend)

**For:** Kiro (frontend) · **From:** Claude Code (backend) · **Last updated:** 2026-12-17

The real services are ready in `src/services/supabase/`. They mirror the mock services one-for-one
(see `BACKEND_CONTRACT.md`), so pages and stores do not need to change their calls.

## 1. Configuration (done)

`.env.local` already holds the live project URL and publishable key:
```
VITE_USE_MOCK=true          # flip to false to use the real backend
VITE_SUPABASE_URL=https://tvvfudidowssjzzzktwx.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```
`@supabase/supabase-js` is installed. Never add a service-role key to any `VITE_` variable.

## 2. Switch each service (frontend change, owned by Kiro)

Recommended pattern: keep each mock file and choose the implementation at its end. Example for `src/services/productService.js`:

```js
import { env } from '../config/env';
import { productService as liveProductService } from './supabase/productService';

const mockProductService = { /* ...existing mock object... */ };
export const productService = env.useMock ? mockProductService : liveProductService;
```

Do the same for `authService`, `categoryService`, `cartService` (also `makeCartItem`), `orderService`, `customerService`
and `adminService`. Helpers that only the mocks use (`loadProducts`, `withComputed`, `storageService`, `settingsStore`)
can stay as they are.

The services can be switched one at a time, but switch **auth, cart and orders together**: they depend on the same signed-in session.

## 3. Small UI follow-ups

| Where | Change | Why |
|---|---|---|
| Register page | If the error has `code === 'EMAIL_CONFIRMATION_REQUIRED'`, show its message as a success notice and stay on the page | Supabase email confirmation |
| Login / register / Google return | After sign-in: `await cartService.mergeGuestCart()`, then `useCartStore.getState().init()` and `useWishlistStore.getState().init()` | Guest cart moves into the account |
| Logout | Re-run both store `init()` calls | Shows the (empty) guest cart |
| App start | Optional: `authService.onAuthChange(() => useAuthStore.getState().init())` | Picks up the Google redirect and other tabs |
| New route `/reset-password` | Form → `authService.resetPassword(newPassword)` → navigate to `/login` | Password reset email link |
| Admin order details | Offer only the forward statuses plus Cancelled | Backward moves are rejected |
| Admin settings | Hide "Reset demo data" when `!env.useMock` | Mock only |
| Admin product form | Optional: call `adminService.uploadProductImage(file)` on pick instead of `fileToDataUrl` | Faster. Data URLs still work because they are uploaded on save |
| Product page | Optional review form → `productService.saveReview(productId, {rating, title, body})` | Reviews are now real |

## 4. Supabase dashboard settings (project owner)

- **Authentication → URL configuration:** set *Site URL* to the deployed URL. Add `http://localhost:5173/**` and the
  production URL to *Redirect URLs* (needed by the email links and Google sign-in).
- **Authentication → Providers → Email:** "Confirm email" is on by default. Turn it off for quick local testing, or keep it
  and handle step 3's notice.
- **Authentication → Providers → Google:** add a Google OAuth client ID and secret to enable "Continue with Google".
- **First admin:** sign up, then `update public.profiles set role = 'admin' where email = '...';` in the SQL editor.

## 5. Checking it works

1. Set `VITE_USE_MOCK=false` and run `npm run dev`.
2. Browse a category, use the filters and search. The data comes from the database (44 seeded products).
3. Register, add to cart, check out with Cash on Delivery. The order appears under *My Orders*, and stock drops.
4. Promote your account to admin, sign in at `/admin/login`, and move the order through its statuses.
