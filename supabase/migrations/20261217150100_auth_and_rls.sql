-- Auth integration, helper functions and Row Level Security.
-- Rule of thumb: customers read the public catalogue and their own rows; admins read everything.
-- Every write that touches money or stock goes through a SECURITY DEFINER function instead.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status = 'Active'
  );
$$;

-- True when the signed-in user exists and is not suspended.
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and status <> 'Suspended'
  );
$$;

-- ---------------------------------------------------------------------------
-- New sign-ups get a customer profile. Role is never taken from client metadata.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text := coalesce(new.raw_user_meta_data ->> 'phone', '');
begin
  if v_phone !~ '^[6-9][0-9]{9}$' then
    v_phone := '';
  end if;
  insert into public.profiles (id, name, email, phone, provider)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)), 120),
    lower(coalesce(new.email, '')),
    v_phone,
    coalesce(new.raw_app_meta_data ->> 'provider', 'email')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email equal to the confirmed auth email.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = lower(coalesce(new.email, '')) where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------------
-- Column-level privileges on profiles: a user may change only these fields of their own row.
-- role / status / email / provider are changed only by triggers or admin functions.
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name, phone, prefs, last_active_at) on public.profiles to authenticated;

-- Orders, order lines and history are written only by functions.
revoke insert, update, delete on public.orders, public.order_items, public.order_status_history from anon, authenticated;
-- Settings are changed only by admins, through RLS below.
revoke insert, delete on public.store_settings from anon, authenticated;

-- Product counters (rating, review_count, sold) and the generated discount are maintained by the server.
revoke insert, update on public.products from anon, authenticated;
grant insert (id, slug, name, brand, category_id, description, mrp, price, featured, active, images, attributes, specifications, tags)
  on public.products to authenticated;
grant update (slug, name, brand, category_id, description, mrp, price, featured, active, images, attributes, specifications, tags)
  on public.products to authenticated;

-- Review authors cannot set verified/helpful themselves.
revoke insert, update on public.reviews from anon, authenticated;
grant insert (product_id, user_id, author_name, rating, title, body) on public.reviews to authenticated;
grant update (rating, title, body) on public.reviews to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.categories           enable row level security;
alter table public.products             enable row level security;
alter table public.product_variants     enable row level security;
alter table public.addresses            enable row level security;
alter table public.cart_items           enable row level security;
alter table public.wishlist_items       enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;
alter table public.reviews              enable row level security;
alter table public.store_settings       enable row level security;

-- profiles
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- categories
create policy "categories: public read active" on public.categories
  for select to anon, authenticated
  using (active or (select public.is_admin()));
create policy "categories: admin insert" on public.categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "categories: admin update" on public.categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categories: admin delete" on public.categories
  for delete to authenticated using ((select public.is_admin()));

-- products
create policy "products: public read active" on public.products
  for select to anon, authenticated
  using (active or (select public.is_admin()));
create policy "products: admin insert" on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy "products: admin update" on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "products: admin delete" on public.products
  for delete to authenticated using ((select public.is_admin()));

-- product_variants (visible when their product is visible)
create policy "variants: public read" on public.product_variants
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and (p.active or (select public.is_admin()))));
create policy "variants: admin insert" on public.product_variants
  for insert to authenticated with check ((select public.is_admin()));
create policy "variants: admin update" on public.product_variants
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "variants: admin delete" on public.product_variants
  for delete to authenticated using ((select public.is_admin()));

-- addresses
create policy "addresses: read own or admin" on public.addresses
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "addresses: insert own" on public.addresses
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "addresses: update own" on public.addresses
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "addresses: delete own" on public.addresses
  for delete to authenticated using (user_id = (select auth.uid()));

-- cart_items
create policy "cart: read own" on public.cart_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "cart: insert own" on public.cart_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cart: update own" on public.cart_items
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cart: delete own" on public.cart_items
  for delete to authenticated using (user_id = (select auth.uid()));

-- wishlist_items
create policy "wishlist: read own" on public.wishlist_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "wishlist: insert own" on public.wishlist_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "wishlist: delete own" on public.wishlist_items
  for delete to authenticated using (user_id = (select auth.uid()));

-- orders (read only; writes go through functions)
create policy "orders: read own or admin" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "order_items: read via order" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin()))));
create policy "order_history: read via order" on public.order_status_history
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin()))));

-- reviews
create policy "reviews: public read" on public.reviews
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and (p.active or (select public.is_admin()))));
create policy "reviews: insert own" on public.reviews
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));
create policy "reviews: update own" on public.reviews
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "reviews: delete own or admin" on public.reviews
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- store_settings: anyone may read (delivery rules are shown on the storefront); admins update.
create policy "settings: public read" on public.store_settings
  for select to anon, authenticated using (true);
create policy "settings: admin update" on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
