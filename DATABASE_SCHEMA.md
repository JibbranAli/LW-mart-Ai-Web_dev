# LW Mart Database Schema

**Owner:** Claude Code (backend) · Supabase project `tvvfudidowssjzzzktwx` · Postgres 17 · **Last updated:** 2026-12-17

The source of truth is `supabase/migrations/` (applied in filename order). This file explains them.
**The frontend must not change migrations, policies or SQL functions.** Ask through `DEVELOPMENT_STATUS.md`.

## Tables (schema `public`)

| Table | Purpose | Key columns |
|---|---|---|
| `profiles` | One row per auth user, created by a trigger on sign-up | `id` (= `auth.users.id`), `name`, `email`, `phone`, `role` (`customer`/`admin`), `status` (`Active`/`Inactive`/`Suspended`), `provider`, `prefs` jsonb, `last_active_at` |
| `categories` | Category tree (any depth through `parent_id`) | `slug` unique, `parent_id`, `filter_group` (inherited by children), `active`, `sort_order` |
| `products` | Catalogue | `slug` unique, `category_id`, `mrp`, `price` (≤ mrp), `discount` (generated %), `images` text[] (1–12), `attributes` jsonb, `specifications` jsonb, `tags`, `rating`, `review_count`, `sold`, `featured`, `active` |
| `product_variants` | Colour/size options. **Stock lives here only.** | `product_id`, `sku` unique, `color`, `size`, `stock` ≥ 0, unique (product, lower(color), lower(size)) |
| `addresses` | Saved delivery addresses | `user_id`, `label`, `name`, `phone`, `line1`, `line2`, `city`, `state`, `pincode`, `is_default` (at most one per user) |
| `cart_items` | Signed-in customer carts | PK (`user_id`, `variant_id`), `product_id`, `qty` 1–10 |
| `wishlist_items` | Wishlists | PK (`user_id`, `product_id`) |
| `orders` | Order header | `id` text `LW1001`… (sequence), `user_id`, `customer_*`, `shipping_address` jsonb, `item_count`, `mrp_total`, `discount`, `subtotal`, `delivery`, `total`, `payment_method`, `payment_status`, `status` |
| `order_items` | Snapshot of each purchased line | `order_id`, `product_id`/`variant_id` (set null if deleted later), `slug`, `name`, `brand`, `image`, `color`, `size`, `qty`, `price`, `mrp` |
| `order_status_history` | Order timeline | `order_id`, `status`, `note`, `changed_by`, `created_at` |
| `reviews` | Product reviews (one per customer per product) | `product_id`, `user_id`, `author_name`, `rating` 1–5, `title`, `body`, `verified`, `helpful` |
| `store_settings` | Single row (`id = true`) | `delivery_charge`, `free_delivery_above`, `low_stock_threshold`, `cod_enabled`, `cod_limit`, store contact fields |

Enums: `user_role`, `account_status`, `order_status`, `payment_status`.

## Views (security_invoker, so the caller's RLS applies)

- **`product_catalog`**: products joined with category slug/name, resolved `filter_group`, total `stock`, `in_stock` and a
  `variants` jsonb array. Used by every product read.
- **`customer_summaries`**: customers with `total_orders` and `total_spent` (non-cancelled). Only admins see rows other than their own.

## Functions (RPC)

| Function | Who | What it does |
|---|---|---|
| `search_products(p_params jsonb)` | anyone | Storefront listing: category subtree, search tokens, `within`, price/brand/rating/discount/stock/attribute filters, sort, paging. Active products only. |
| `product_filter_options(p_category_slug, p_q, p_keys text[])` | anyone | Brand and attribute counts plus the price range for the filter sidebar. |
| `catalog_matches(p_params)` | anyone | Shared matcher used by the two above. |
| `category_filter_group(id)`, `category_subtree_ids(slug)` | anyone | Category helpers. |
| `place_order(p_items, p_address, p_payment_method)` | customer | Locks variants, checks stock, takes prices from the database, works out delivery and COD rules, writes the order, lines and history, reduces stock, adds to `sold`. Returns the order id. |
| `cancel_my_order(p_order_id)` | customer | Own order, only while Pending/Confirmed. Restocks. |
| `admin_update_order_status(p_order_id, p_status)` | admin | Forward-only transitions, payment status rules, restock on cancel, history row. |
| `admin_save_product(p_product_id, p_data)` | admin | Creates or updates a product and syncs its variant list in one transaction. |
| `admin_set_customer_status(p_user_id, p_status)` | admin | Active / Inactive / Suspended. |
| `admin_dashboard_stats()` | admin | Dashboard counters and revenue. |
| `is_admin()`, `is_active_user()` | used by policies | Helpers for the signed-in user. |

Internal helpers live in schema **`private`** (not exposed through the API): `status_note`, `apply_order_status`,
`attr_values`, the review triggers.

## Triggers

- `auth.users` insert → `handle_new_user()` creates the profile. The role is always `customer`; client metadata can't make anyone an admin.
- `auth.users` email update → `profiles.email` follows.
- `reviews` insert → author name taken from the profile, and `verified` = the reviewer has a Delivered order containing the product.
- `reviews` change → product `rating` / `review_count` recalculated.
- `updated_at` is kept current on every table that has it.

## Security model (Row Level Security is on for every table)

| Data | Anonymous | Customer | Admin |
|---|---|---|---|
| Active categories, products, variants, reviews, settings | read | read | read all (including inactive), write |
| Own profile | – | read, update `name`/`phone`/`prefs` only | read all; status through RPC |
| Addresses | – | own rows (CRUD) | read all |
| Cart / wishlist | – | own rows | – |
| Orders, order items, history | – | read own; write only through RPCs | read all; status through RPC |
| `product-images` storage bucket | public read | public read | upload / update / delete |

Column privileges stop customers from changing `role`, `status`, `email`, product counters (`rating`, `sold`, …)
and review `verified`/`helpful`, even through the raw API. Order, stock and price changes happen only inside
SECURITY DEFINER functions, which check `auth.uid()` and `is_admin()` themselves.

## Storage

Bucket `product-images`: public, 5 MB per file, `image/jpeg|png|webp|avif`. Objects are stored as `products/<uuid>.<ext>`.

## Seed data

`supabase/seed.sql` holds the same demo catalogue as `src/mockData`: 5 categories, 44 products and 399 variants. IDs are
`md5('lwmart:' || mockId)::uuid`, so re-running it is safe. No users or orders are seeded: real accounts come from sign-up.

## Making an admin

Sign up normally on the storefront, then run this in the Supabase SQL editor:
```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```
