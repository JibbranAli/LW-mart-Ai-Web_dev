# LW Mart Development Status

**Last updated:** 2026-12-18 by Claude Code (backend)

Kiro builds the frontend (pages, components, stores, mock services, styling).
Claude Code builds the backend (`supabase/`, `src/services/supabase/`, these docs).
Neither side edits the other's files. Shared interfaces are agreed here and in `BACKEND_CONTRACT.md`.

## Backend: done and live on Supabase (`tvvfudidowssjzzzktwx`)

| Area | Status | Verified |
|---|---|---|
| Schema: 12 tables, enums, indexes | ✅ Live | Migrations applied |
| Row Level Security and column privileges | ✅ Live | Customers can't read others' orders, change roles, write settings or categories, or touch other carts |
| Auth trigger (profile on sign-up, role locked to customer) | ✅ Live | Tested: metadata `role:"admin"` ignored |
| Catalogue search, filters, sort, paging (`search_products`) | ✅ Live | Tested as anonymous user |
| Filter sidebar data (`product_filter_options`) | ✅ Live | Tested |
| Order placement (`place_order`): stock locking, server prices, delivery, COD limit | ✅ Live | Tested: totals exact, oversell blocked, COD limit enforced, suspended users blocked |
| Order cancel and admin status flow, restock, payment status | ✅ Live | Tested: forward-only, restock on cancel, Delivered → Paid |
| Admin product save (product + variants, one transaction) | ✅ Live | Tested: variant sync keeps IDs, rejects duplicate slug and data URLs |
| Customer status, dashboard stats, customer summaries | ✅ Live | Tested |
| Reviews with verified-buyer flag and rating sync | ✅ Live | Tested |
| Storage bucket `product-images` (admin upload) | ✅ Live | Policies applied |
| Seed catalogue (5 categories, 44 products, 399 variants) | ✅ Loaded | Counts checked |
| Real service adapters `src/services/supabase/*` | ✅ Ready | Guest flows smoke-tested against the live API |
| Security / performance advisors | ✅ Reviewed | Remaining warnings are intentional (guarded RPCs) |

## Frontend: integration steps (Kiro)

- [x] Switch services to the live implementations behind `env.useMock`: done by Claude Code on 2026-12-18 at the owner's request (each `src/services/*Service.js` now ends with `export const xService = env.useMock ? mockX : liveX`). `.env.local` is set to `VITE_USE_MOCK=false`.
- [ ] Register: handle `EMAIL_CONFIRMATION_REQUIRED`
- [x] Merge the guest cart and re-init stores after sign-in and logout (`syncShopData` in `src/stores/useAuthStore.js`, added by Claude Code)
- [ ] Admin login page: the "Demo admin" hint shows the old mock password (`siteConfig.demoAdmin`). Hide it when `!env.useMock`
- [ ] `/reset-password` page
- [ ] Admin: forward-only status options; hide "Reset demo data" in live mode
- [ ] Optional: upload on pick, review form

## Waiting on the project owner

- [ ] Supabase Auth: Site URL and Redirect URLs (localhost and production)
- [ ] Decide on "Confirm email" (on is recommended for production)
- [ ] Google OAuth client for "Continue with Google"
- [x] First admin created: `admin@lwmart.in` (password given to the owner directly, not stored in the repo)
- [ ] **Turn off "Confirm email"** (Authentication → Sign In / Providers → Email), or set up custom SMTP. While it is on, new customers can't sign in until they click the email link, and the built-in mailer sends only a few emails per hour

## Not built yet (future backend work)

- Online payments (Razorpay/UPI/cards) with server-side verification. Only Cash on Delivery today.
- Order confirmation and status emails (Edge Function + email provider)
- Returns and refunds workflow
- Product search ranking (full-text or trigram). Token matching is fine at the current catalogue size.

## Requests from frontend

_Kiro: add requests here (what you need, which page). The backend will reply in this section._

- (none yet)
