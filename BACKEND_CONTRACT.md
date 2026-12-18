# LW Mart Backend Contract

**Owner:** Claude Code (backend) · **Consumer:** Kiro (frontend) · **Last updated:** 2026-12-17

This is the agreement between the frontend and the Supabase backend. The real services in
`src/services/supabase/` keep **the same function names, arguments and return shapes** as the mock
services in `src/services/*.js`. Where behaviour differs, it is listed under **Differences from the mock**.
If you need a field or a function that is not here, add a note under "Requests from frontend" in
`DEVELOPMENT_STATUS.md` and the backend will add it.

- Supabase project: `tvvfudidowssjzzzktwx` (`https://tvvfudidowssjzzzktwx.supabase.co`)
- Client config: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable key) in `.env.local`
- Money: INR, plain numbers (e.g. `71999`). Dates: ISO-8601 strings (UTC).
- IDs: UUID strings, except order ids, which stay `LW1001`, `LW1002`, …
- Errors: every function throws a normal `Error` whose `message` can be shown to the user as-is.
  `error.code` carries the Postgres/Supabase code when there is one (e.g. `EMAIL_CONFIRMATION_REQUIRED`).

---

## Shared object shapes

### Product
```js
{
  id, slug, name, brand,
  categoryId, categorySlug, categoryName,      // categorySlug/categoryName are new (not in mock)
  group,                                        // filter group: 'mobile' | 'laptop' | 'clothing' | null
  description, mrp, price, discount,            // discount = % off, computed by the database
  rating, reviewCount, sold, featured, active,
  images: string[],                             // https URLs; images[0] is the primary image
  variants: [{ id, sku, color, size, stock }],
  attributes: { [key]: string | string[] },     // keys come from src/config/filterConfig.js
  specifications: { [label]: string },
  tags: string[], createdAt, updatedAt,
  stock, inStock                                // stock = sum of variant stock
}
```

### Category
`{ id, slug, name, parentId, filterGroup, icon, image, description, active, order }`.
`filterGroup` is already resolved, so subcategories inherit their parent's group.

### User (public profile)
`{ id, name, email, phone, role: 'customer'|'admin', status: 'Active'|'Inactive'|'Suspended', provider, prefs, createdAt, lastActiveAt }`

### Address
`{ id, userId, label, name, phone, line1, line2, city, state, pincode, isDefault }`.
`phone` must be a 10-digit Indian mobile number (`^[6-9]\d{9}$`) and `pincode` must be 6 digits (`^[1-9]\d{5}$`). The database rejects anything else.

### Cart item
`{ key: 'productId:variantId', productId, variantId, slug, name, brand, image, color, size, price, mrp, qty, maxStock }`

### Order
```js
{
  id: 'LW1001', userId,
  customer: { name, email, phone },
  items: [{ productId, variantId, slug, name, brand, image, color, size, qty, price, mrp }],  // snapshot at purchase
  shippingAddress: { name, phone, line1, line2, city, state, pincode },
  pricing: { itemCount, mrpTotal, discount, subtotal, delivery, total },
  paymentMethod: 'Cash on Delivery',
  paymentStatus: 'Pending'|'Paid'|'Cancelled'|'Refunded'|'Failed',
  status: 'Pending'|'Confirmed'|'Processing'|'Shipped'|'Delivered'|'Cancelled',
  timeline: [{ status, date, note }],     // oldest first
  createdAt, updatedAt
}
```

### Settings
`{ storeName, supportEmail, supportPhone, deliveryCharge, freeDeliveryAbove, lowStockThreshold, codEnabled, codLimit }`

### Review
`{ id, productId, userId, author, rating (1-5), title, body, verified, date, helpful }`

---

## Services

| Service | Function | Returns | Notes |
|---|---|---|---|
| **authService** | `getSession()` | `User \| null` | Suspended users are signed out and get `null`. |
| | `login({email,password})` | `User` | Rejects admin accounts ("must sign in from the admin portal"). |
| | `adminLogin({email,password})` | `User` | Rejects non-admins. |
| | `register({name,email,phone,password})` | `User` | ⚠ May throw `code: 'EMAIL_CONFIRMATION_REQUIRED'`. See differences. |
| | `loginWithGoogle(redirectPath?)` | `null` | ⚠ Redirects the browser to Google. |
| | `forgotPassword(email)` | `{ sent: true }` | Never reveals whether the email exists. |
| | `resetPassword(newPassword)` | `true` | **New.** For the `/reset-password` page opened from the email link. |
| | `logout()` | `true` | |
| | `updateProfile(userId,{name,phone,email})` | `User` | ⚠ An email change sends a confirmation link first. |
| | `updatePreferences(userId, prefs)` | `User` | Merged into `prefs`. |
| | `changePassword(userId,{currentPassword,newPassword})` | `true` | Checks the current password first. |
| | `onAuthChange(cb)` | `unsubscribe()` | **New.** `cb(event)` on SIGNED_IN / SIGNED_OUT / TOKEN_REFRESHED. |
| **categoryService** | `getAll({includeInactive})`, `getTree(...)`, `getBySlug(slug)`, `getBreadcrumb(slug)` | as mock | Customers only ever receive active categories. |
| | `create(data)`, `update(id,data)`, `remove(id, productCount)` | as mock | Admin only (RLS). |
| **productService** | `list({categorySlug,q,within,filters,sort,page,pageSize})` | `{items,total,page,pageSize,totalPages}` | Runs in the database. `pageSize` max 60. |
| | `getBySlug`, `getById`, `getByIds(ids)` | `Product \| null` / `Product[]` | Active products only. |
| | `suggest(q, categorySlug)` | `{products, categories}` | |
| | `getFilterOptions(categorySlug, q)` | `{groupKey, filters, brands, attrs, price}` | Same shape as the mock. |
| | `getHomeSections()` | `{deals, smartphones, laptops, mens, womens, bestSellers, recommended, featured}` | |
| | `getRelated(product, limit)` | `Product[]` | |
| | `getReviews(product)` | `Review[]` | ⚠ Real reviews. Empty until customers write some. |
| | `saveReview(productId,{rating,title,body})` | `Review` | **New.** Signed-in customer creates or edits their review. |
| **cartService** | `getCart()`, `addItem(product,variantId,qty)`, `updateQuantity(key,qty)`, `removeItem(key)`, `clear()`, `refresh()` | as mock | Guests: localStorage. Signed in: database. |
| | `getRules()` | `{deliveryCharge, freeDeliveryAbove}` | Synchronous, cached. Refreshed by `getCart()` and `refresh()`. |
| | `mergeGuestCart()` | `CartItem[]` | **New.** Call once right after sign-in. |
| | `getWishlist()`, `toggleWishlist(id)`, `getWishlistProducts()` | as mock | |
| **orderService** | `placeOrder({address, items, paymentMethod})` | `Order` | ⚠ The server decides prices. See differences. |
| | `getMyOrders(userId)`, `getById(id, userId?)` | `Order[]` / `Order \| null` | |
| | `cancel(id)` | `Order` | Only while Pending or Confirmed. |
| | `listAll({q,status})` | `Order[]` | Admin. Newest 500. |
| | `updateStatus(id, status)` | `Order` | Admin. ⚠ Statuses only move forward. |
| **customerService** | `getAddresses`, `saveAddress`, `removeAddress`, `setDefaultAddress` | as mock | |
| | `listCustomers()`, `getCustomer(id)`, `setStatus(id, status)` | as mock | Admin. |
| **adminService** | `getStats()` | as mock | |
| | `listProducts`, `getProduct`, `createProduct`, `updateProduct`, `setProductActive`, `deleteProduct` | as mock | Product save is one database transaction. |
| | `listInventory()`, `updateVariantStock(productId, variantId, stock)` | as mock | |
| | `getSettings()`, `saveSettings(values)` | `Settings` | |
| | `resetDemoData()` | throws | ⚠ Mock mode only. Hide the button when `env.useMock` is false. |
| | `uploadProductImage(fileOrDataUrl)` | `string` (https URL) | **New.** JPEG/PNG/WebP/AVIF, max 5 MB. |

---

## Differences from the mock (the frontend must handle these)

1. **Registration and email confirmation.** If Supabase "Confirm email" is on, `register` throws an Error with
   `code === 'EMAIL_CONFIRMATION_REQUIRED'` and a friendly message. Show it as a success notice ("check your inbox"),
   not as an error.
2. **Google sign-in redirects.** `loginWithGoogle()` leaves the page. The user comes back to `redirectPath`
   (default `/account`) already signed in, and `getSession()` at app start picks them up. This needs the Google provider
   switched on in the Supabase dashboard (see `INTEGRATION_GUIDE.md`).
3. **Password reset needs a `/reset-password` route.** The emailed link opens `/reset-password`. That page asks
   for a new password and calls `authService.resetPassword(newPassword)`.
4. **Placing an order.** Only `variantId` and `qty` from each item are sent. The database re-reads prices,
   checks stock, applies the delivery charge and the COD limit, and returns the stored order. `userId` and `customer`
   are ignored because the signed-in account is used. Only `'Cash on Delivery'` is accepted until a payment gateway is added.
   A customer can't place more than 10 units of one variant.
5. **Order status moves forward only:** Pending → Confirmed → Processing → Shipped → Delivered, and Cancelled
   from any status before Delivered. Delivered and Cancelled are final. Delivered sets the payment to Paid. Cancelled restocks the items.
   The admin status dropdown should offer only the forward steps plus Cancelled.
6. **Cart and wishlist after sign-in and sign-out.** After a successful login or registration call
   `cartService.mergeGuestCart()`, then re-run `useCartStore.getState().init()` and `useWishlistStore.getState().init()`.
   After logout, re-run both `init()` calls as well.
7. **Images.** The database accepts only `https://` image URLs. `createProduct` / `updateProduct` automatically upload
   any `data:` URL they receive, so the current form keeps working. Uploading on file pick with `uploadProductImage(file)` is
   faster and avoids large data URLs in memory.
8. **Reviews are real.** The mock invented reviews. Here a new product has none, and the seeded `rating`/`reviewCount`
   are placeholders until the first real review arrives (from then on they are calculated from real reviews).
9. **Email change.** `updateProfile` with a new email sends a confirmation link. `user.email` changes only after it is confirmed.
10. **resetDemoData** is mock-only.

## Requests

Add new needs to `DEVELOPMENT_STATUS.md → Requests from frontend`. The backend will update this file when it answers.
