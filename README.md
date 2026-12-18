# LW Mart

**Everything You Need. All in One Place.**

A responsive e-commerce storefront and admin portal built with React, Vite, Tailwind CSS, React Router and Zustand. This phase is **frontend only**. All data comes from mock services backed by `localStorage`. No backend, database or real authentication is connected.

## Setup

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Copy `.env.example` to `.env` if you want to change settings. Nothing is required in this phase, and no secrets are used.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | demo@lwmart.in | Demo@123 |
| Admin (`/admin/login`) | admin@lwmart.in | Admin@123 |

The demo customer has sample orders in several statuses. "Continue with Google" is simulated and creates a mock Google user.

Admin > Settings > **Reset demo data** restores all sample data.

## What is included

- Storefront: home, category and search listings with URL-based filters, sorting and pagination, product details with variants, cart (persisted), wishlist, 5-step checkout (Cash on Delivery, simulated), order confirmation.
- Account: profile, orders with tracking and cancellation, saved addresses, settings.
- Admin: dashboard, products (add, edit, activate, delete, image upload), categories, inventory, orders (status changes), customers, settings.
- 44 sample products (12 phones, 10 laptops, 11 men's, 11 women's) with INR pricing.

## Project structure

```
src/
  components/   common/, layout/, product/, home/, cart/, checkout/, account/, admin/
  config/       siteConfig.js, filterConfig.js, env.js
  hooks/        useAsync, useForm, useDebounce, useCategories, ...
  layouts/      MainLayout, AuthLayout, AccountLayout, AdminLayout
  mockData/     categories, products, users, orders, reviews
  pages/        storefront pages, auth/, account/, admin/
  routes/       AppRoutes.jsx, guards.jsx
  services/     authService, productService, categoryService, cartService,
                orderService, customerService, adminService, storageService
  stores/       useAuthStore, useCartStore, useWishlistStore, useUIStore
  utils/        format, validators, pricing, filterParams, orderUtils, image
tests/          smoke.mjs, journey.mjs
```

Rule: components and pages never import `mockData` directly. They call services, and every service function returns a Promise.

## Extending

- **New category:** add it in Admin > Categories (or `mockData/categories.js`). Subcategories use `parentId`.
- **New filter set** (for example Books): add a group to `config/filterConfig.js` and point a category's `filterGroup` at it.

## Tests

With the dev server running, and Microsoft Edge installed:

```bash
npm run test:smoke     # opens every route, reports console errors
npm run test:journey   # customer shopping journey + admin management journey
```

The tests use `playwright-core` with the installed Edge browser. No browser download is needed.

## Known limitations

- Product photos are hot-linked from Unsplash and are matched to products by category, not individually reviewed. Some photos may not show the exact product. If an image fails to load, a placeholder is shown. Replace URLs in `src/mockData/products.js` (`IMAGE_POOLS`) or upload your own in the admin product form.
- Passwords in mock data are plain text. This exists only because it is a mock. Supabase Auth replaces it.
- Customer and admin share one session. Signing in as admin signs the customer out.
- Uploaded images are shrunk and stored in `localStorage` (about 5 MB limit).

See `FRONTEND_HANDOFF.md` for routes, schemas, service contracts and the Supabase integration plan.
