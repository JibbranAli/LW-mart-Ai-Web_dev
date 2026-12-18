# LW Mart: Frontend Handoff

## 1. Routes

### Storefront
| Path | Page | Access |
| --- | --- | --- |
| `/` | Home | public |
| `/products` | All products (listing) | public |
| `/category/:slug` | Category / subcategory listing | public |
| `/search?q=&category=` | Search results (same listing page) | public |
| `/product/:slug` | Product details | public |
| `/cart`, `/wishlist` | Cart, wishlist | public |
| `/login`, `/register`, `/forgot-password` | Auth | guests only |
| `/checkout`, `/order-success/:id` | Checkout, confirmation | customer |
| `/account`, `/account/orders`, `/account/orders/:id`, `/account/addresses`, `/account/settings` | Dashboard | customer |

Listing URL params: `q, category, sort, page, within, minPrice, maxPrice, brand, rating, discount, stock, a_<attr>` (comma separated values).
Login accepts `?redirect=/path` (only in-app paths are honoured).

### Admin
`/admin/login` (public), then, for role `admin`: `/admin`, `/admin/products`, `/admin/products/new`, `/admin/products/:id/edit`, `/admin/categories`, `/admin/inventory`, `/admin/orders`, `/admin/orders/:id`, `/admin/customers`, `/admin/customers/:id`, `/admin/settings`.

Guards live in `src/routes/guards.jsx`: `ProtectedRoute`, `GuestRoute`, `AdminRoute`. These are UX only. Real authorization must be enforced by Supabase RLS.

## 2. Mock data schemas

```js
Category { id, slug, name, parentId|null, filterGroup|null /* inherited from parent */,
           icon, image, description, active, order }

Product  { id, slug, name, brand, categoryId /* leaf */, group, description,
           mrp, price, discount /* computed */, rating, reviewCount, sold,
           featured, active, images[], tags[], createdAt,
           variants: [{ id, sku, color, size /* storage for phones/laptops */, stock }],
           attributes: { ram, processor, battery, screenSize, os, graphics, gender,
                         material, fit, color[], storage[]|size[] },
           specifications: { [label]: value } }
// computed on read: stock (sum of variants), inStock

User     { id, name, email, phone, password /* mock only */, role: 'customer'|'admin',
           status: 'Active'|'Inactive'|'Suspended', createdAt, lastActiveAt, prefs }
Address  { id, userId, label, name, phone, line1, line2, city, state, pincode, isDefault }

CartItem { key: `${productId}:${variantId}`, productId, variantId, slug, name, brand, image,
           color, size, price, mrp, qty, maxStock }

Order    { id /* LW1001 */, userId, customer{name,email,phone},
           items: [{ productId, variantId, slug, name, brand, image, color, size, qty, price, mrp }],
           shippingAddress, pricing{ itemCount, mrpTotal, discount, subtotal, delivery, total },
           paymentMethod, paymentStatus: 'Pending'|'Paid'|'Cancelled'|'Refunded'|'Failed',
           status: 'Pending'|'Confirmed'|'Processing'|'Shipped'|'Delivered'|'Cancelled',
           timeline: [{ status, date, note }], createdAt }

Settings { storeName, supportEmail, supportPhone, deliveryCharge, freeDeliveryAbove,
           lowStockThreshold, codEnabled, codLimit }
```

Order lines are **snapshots** (name, price, image copied at purchase time). Keep this in the database.

## 3. Service contracts

All functions are async. When replacing with Supabase, keep the same arguments and resolved shapes. Errors are thrown as `Error` with a user-readable `message`.

| Service | Function | Resolves with |
| --- | --- | --- |
| authService | `getSession()` | user \| null |
| | `login({email,password})`, `adminLogin(...)`, `register({name,email,phone,password})`, `loginWithGoogle()` | user |
| | `logout()`, `forgotPassword(email)`, `changePassword(userId,{currentPassword,newPassword})` | boolean / `{sent}` |
| | `updateProfile(userId,{name,phone,email})`, `updatePreferences(userId,prefs)` | user |
| productService | `list({categorySlug,q,within,filters,sort,page,pageSize})` | `{items,total,page,pageSize,totalPages}` |
| | `getBySlug(slug)`, `getById(id)`, `getByIds(ids)`, `getRelated(product)`, `getReviews(product)` | product(s) / reviews |
| | `suggest(q,categorySlug)` | `{products,categories}` |
| | `getFilterOptions(categorySlug,q)` | `{groupKey,filters,brands,attrs,price}` with counts |
| | `getHomeSections()` | `{deals,smartphones,laptops,mens,womens,bestSellers,recommended,featured}` |
| categoryService | `getAll`, `getTree`, `getBySlug`, `getBreadcrumb`, `create`, `update`, `remove` | categories |
| cartService | `getCart`, `addItem`, `updateQuantity`, `removeItem`, `clear`, `refresh` | CartItem[] (`refresh` also returns `notices`) |
| | `getWishlist`, `toggleWishlist`, `getWishlistProducts` | ids / products |
| orderService | `placeOrder({userId,customer,address,items,paymentMethod})` | order |
| | `getMyOrders(userId)`, `getById(id,userId?)`, `cancel(id,userId)` | orders |
| | `listAll({q,status})`, `updateStatus(id,status)` | orders (admin) |
| customerService | `getAddresses`, `saveAddress`, `removeAddress`, `setDefaultAddress` | addresses |
| | `listCustomers()`, `getCustomer(id)`, `setStatus(id,status)` | admin |
| adminService | `getStats`, `listProducts`, `getProduct`, `createProduct`, `updateProduct`, `setProductActive`, `deleteProduct` | admin |
| | `listInventory`, `updateVariantStock`, `getSettings`, `saveSettings`, `resetDemoData` | admin |
| storageService | `get/set/remove`, `collection(name, seed)`, `saveCollection`, `resetAll` | mock DB only. Delete in Phase 2 |

`filters` object: `{ minPrice, maxPrice, brand[], rating, discount, stock:''|'in'|'out', attrs:{ [key]: string[] } }`.

## 4. State management (Zustand)

| Store | Holds | Notes |
| --- | --- | --- |
| `useAuthStore` | `user, initialized, loading` | `init()` restores the session at app start |
| `useCartStore` | `items, rules, buyNowItem` | cart persisted via cartService. `buyNowItem` is memory only |
| `useWishlistStore` | `ids` | |
| `useUIStore` | `toasts` | `toast.success/error/info()` helper |

Stores call services only. Pages use `useAsync` for read data and `useForm` for forms.

## 5. Supabase integration plan

1. Add `@supabase/supabase-js` and a `src/services/supabaseClient.js` using `env.supabaseUrl` and `env.supabaseAnonKey`. Never expose the service-role key to the browser.
2. Replace the body of each service function. Do not change signatures. Remove `delay()` calls and `storageService` usage.
3. Suggested tables: `profiles` (links to `auth.users`, with `role`, `status`), `categories`, `products`, `product_variants`, `product_images`, `addresses`, `cart_items`, `wishlist_items`, `orders`, `order_items`, `order_status_history`, `reviews`, `settings`.
4. `authService`: use `supabase.auth.signInWithPassword`, `signUp`, `signInWithOAuth({provider:'google'})`, `resetPasswordForEmail`, `updateUser`. Subscribe with `onAuthStateChange` inside `useAuthStore.init`. Role comes from `profiles.role`. Add a "reset password" page for the email link.
5. **Security (required):** enable Row Level Security on every table. Customers read active products and read/write only their own rows. Admin writes must be allowed only for `profiles.role = 'admin'`. Frontend route guards are not security.
6. **Orders:** create the order, deduct stock and compute totals in a Postgres function (RPC) or Edge Function in one transaction. The mock does this on the client, which is not safe for production. The server must recompute prices and check stock and the COD limit.
7. **Search and filters:** move `productService.list` and `getFilterOptions` to SQL (full-text search, indexes on `category_id, brand, price` and a JSONB `attributes` column). Keep the same filter object shape.
8. **Images:** upload to Supabase Storage in the admin form instead of data URLs. `ImageUploader` logic in `AdminProductFormPage` only needs to swap `fileToDataUrl` for an upload call returning a public URL.
9. Move settings (`deliveryCharge`, `codLimit`, etc.) to the `settings` table. Pricing must also be enforced server-side.
10. Remove plain-text `password` from `mockData/users.js` and the demo credentials hints on the login pages.
11. Cart: merge the local cart into `cart_items` on login.

## 6. Open items for Phase 2

- Real payment gateway (checkout step 4 currently offers Cash on Delivery only).
- Email notifications for orders and password reset.
- Customer review submission (reviews are generated read-only samples).
- Real product photography to replace stock photos.
