-- LW Mart core schema.
-- Owner: Claude Code (backend). The frontend reads this through BACKEND_CONTRACT.md.
-- Money is numeric(12,2) in INR. Times are timestamptz (UTC).

-- ---------------------------------------------------------------------------
-- Enumerations. Values match the strings the frontend already uses.
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'admin');
create type public.account_status as enum ('Active', 'Inactive', 'Suspended');
create type public.order_status as enum ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled');
create type public.payment_status as enum ('Pending', 'Paid', 'Failed', 'Refunded', 'Cancelled');

-- Keeps updated_at current on every UPDATE.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth.users row, created by trigger on sign-up.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  name            text not null default '' check (char_length(name) <= 120),
  email           text not null,
  phone           text not null default '' check (phone = '' or phone ~ '^[6-9][0-9]{9}$'),
  role            public.user_role not null default 'customer',
  status          public.account_status not null default 'Active',
  provider        text not null default 'email',
  prefs           jsonb not null default '{"orderEmails": true, "offers": false}'::jsonb check (jsonb_typeof(prefs) = 'object'),
  created_at      timestamptz not null default now(),
  last_active_at  timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- categories: flat list, nesting through parent_id (any depth).
-- filter_group selects a filter set from src/config/filterConfig.js; children inherit it.
-- ---------------------------------------------------------------------------
create table public.categories (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null check (char_length(btrim(name)) between 1 and 80),
  parent_id     uuid references public.categories (id) on delete restrict,
  filter_group  text check (filter_group is null or filter_group ~ '^[a-z0-9_]+$'),
  icon          text not null default 'Tag',
  image         text not null default '',
  description   text not null default '',
  active        boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (parent_id is distinct from id)
);
create index categories_parent_idx on public.categories (parent_id);
create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- products + product_variants. Stock lives on variants only.
-- ---------------------------------------------------------------------------
create table public.products (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name            text not null check (char_length(btrim(name)) between 1 and 200),
  brand           text not null default 'Generic',
  category_id     uuid not null references public.categories (id) on delete restrict,
  description     text not null default '',
  mrp             numeric(12,2) not null check (mrp > 0),
  price           numeric(12,2) not null check (price > 0),
  discount        integer generated always as (case when mrp > price then round((mrp - price) / mrp * 100)::integer else 0 end) stored,
  featured        boolean not null default false,
  active          boolean not null default true,
  images          text[] not null default '{}' check (cardinality(images) between 1 and 12),
  attributes      jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  specifications  jsonb not null default '{}'::jsonb check (jsonb_typeof(specifications) = 'object'),
  tags            text[] not null default '{}',
  rating          numeric(2,1) not null default 0 check (rating between 0 and 5),
  review_count    integer not null default 0 check (review_count >= 0),
  sold            integer not null default 0 check (sold >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (price <= mrp)
);
create index products_category_idx on public.products (category_id);
create index products_active_idx on public.products (active);
create index products_attributes_idx on public.products using gin (attributes);
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

create table public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  sku         text not null unique,
  color       text not null default '',
  size        text not null default '',
  stock       integer not null default 0 check (stock >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index product_variants_option_uidx on public.product_variants (product_id, lower(color), lower(size));
create index product_variants_product_idx on public.product_variants (product_id);
create trigger product_variants_touch before update on public.product_variants for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Customer data: addresses, cart, wishlist.
-- ---------------------------------------------------------------------------
create table public.addresses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  label       text not null default 'Home' check (char_length(label) <= 30),
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  phone       text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1       text not null check (char_length(btrim(line1)) between 1 and 200),
  line2       text not null default '' check (char_length(line2) <= 200),
  city        text not null check (char_length(btrim(city)) between 1 and 80),
  state       text not null check (char_length(btrim(state)) between 1 and 80),
  pincode     text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  is_default  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default_uidx on public.addresses (user_id) where is_default;
create trigger addresses_touch before update on public.addresses for each row execute function public.touch_updated_at();

create table public.cart_items (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  variant_id  uuid not null references public.product_variants (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  qty         integer not null check (qty between 1 and 10),
  added_at    timestamptz not null default now(),
  primary key (user_id, variant_id)
);
create index cart_items_product_idx on public.cart_items (product_id);

create table public.wishlist_items (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index wishlist_items_product_idx on public.wishlist_items (product_id);

-- ---------------------------------------------------------------------------
-- Orders. Rows are written only by SECURITY DEFINER functions (see functions migration).
-- Order ids look like LW1001, matching the existing frontend.
-- ---------------------------------------------------------------------------
create sequence public.order_number_seq start with 1001;

create table public.orders (
  id                text primary key default ('LW' || nextval('public.order_number_seq')),
  user_id           uuid references public.profiles (id) on delete set null,
  customer_name     text not null,
  customer_email    text not null,
  customer_phone    text not null default '',
  shipping_address  jsonb not null check (jsonb_typeof(shipping_address) = 'object'),
  item_count        integer not null check (item_count > 0),
  mrp_total         numeric(12,2) not null,
  discount          numeric(12,2) not null,
  subtotal          numeric(12,2) not null,
  delivery          numeric(12,2) not null,
  total             numeric(12,2) not null check (total >= 0),
  payment_method    text not null check (payment_method in ('Cash on Delivery')),
  payment_status    public.payment_status not null default 'Pending',
  status            public.order_status not null default 'Pending',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
alter sequence public.order_number_seq owned by public.orders.id;
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status);
create index orders_created_idx on public.orders (created_at desc);
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- A snapshot of each line at the time of purchase (survives product edits/deletes).
create table public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    text not null references public.orders (id) on delete cascade,
  product_id  uuid references public.products (id) on delete set null,
  variant_id  uuid references public.product_variants (id) on delete set null,
  slug        text not null,
  name        text not null,
  brand       text not null,
  image       text not null default '',
  color       text not null default '',
  size        text not null default '',
  qty         integer not null check (qty between 1 and 10),
  price       numeric(12,2) not null,
  mrp         numeric(12,2) not null
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
create index order_items_variant_idx on public.order_items (variant_id);

create table public.order_status_history (
  id          bigint generated always as identity primary key,
  order_id    text not null references public.orders (id) on delete cascade,
  status      public.order_status not null,
  note        text not null default '',
  changed_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);
create index order_status_history_changed_by_idx on public.order_status_history (changed_by);

-- ---------------------------------------------------------------------------
-- Reviews. One per customer per product. Product rating is kept in sync by trigger.
-- ---------------------------------------------------------------------------
create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  user_id      uuid references public.profiles (id) on delete set null,
  author_name  text not null default '',
  rating       integer not null check (rating between 1 and 5),
  title        text not null default '' check (char_length(title) <= 120),
  body         text not null default '' check (char_length(body) <= 4000),
  verified     boolean not null default false,
  helpful      integer not null default 0 check (helpful >= 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create unique index reviews_one_per_user_uidx on public.reviews (product_id, user_id) where user_id is not null;
create index reviews_product_idx on public.reviews (product_id, created_at desc);
create index reviews_user_idx on public.reviews (user_id);
create trigger reviews_touch before update on public.reviews for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- store_settings: exactly one row (id = true).
-- ---------------------------------------------------------------------------
create table public.store_settings (
  id                   boolean primary key default true check (id),
  store_name           text not null default 'LW Mart',
  support_email        text not null default 'support@lwmart.in',
  support_phone        text not null default '1800-123-4567',
  delivery_charge      numeric(12,2) not null default 49 check (delivery_charge >= 0),
  free_delivery_above  numeric(12,2) not null default 499 check (free_delivery_above >= 0),
  low_stock_threshold  integer not null default 5 check (low_stock_threshold >= 0),
  cod_enabled          boolean not null default true,
  cod_limit            numeric(12,2) not null default 50000 check (cod_limit >= 0),
  updated_at           timestamptz not null default now()
);
insert into public.store_settings (id) values (true);
create trigger store_settings_touch before update on public.store_settings for each row execute function public.touch_updated_at();
