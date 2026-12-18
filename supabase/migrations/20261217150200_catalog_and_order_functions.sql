-- Catalogue views, search, order workflow and admin functions.
-- Functions that change money or stock are SECURITY DEFINER and validate everything themselves.
-- Internal helpers live in schema `private`, which is not exposed through the Data API.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Category helpers
-- ---------------------------------------------------------------------------

-- Filter group of a category, inherited from the nearest ancestor that sets one.
create or replace function public.category_filter_group(p_category_id uuid)
returns text
language sql
stable
set search_path = ''
as $$
  with recursive up as (
    select c.id, c.parent_id, c.filter_group, 0 as depth from public.categories c where c.id = p_category_id
    union all
    select c.id, c.parent_id, c.filter_group, up.depth + 1
    from public.categories c join up on c.id = up.parent_id
    where up.filter_group is null and up.depth < 20
  )
  select filter_group from up where filter_group is not null order by depth limit 1;
$$;

-- The category with this slug plus all of its descendants.
create or replace function public.category_subtree_ids(p_slug text)
returns setof uuid
language sql
stable
set search_path = ''
as $$
  with recursive down as (
    select c.id, 0 as depth from public.categories c where c.slug = p_slug
    union all
    select c.id, down.depth + 1 from public.categories c join down on c.parent_id = down.id where down.depth < 20
  )
  select id from down;
$$;

-- ---------------------------------------------------------------------------
-- product_catalog: products with category info, computed stock and their variants.
-- security_invoker = true, so the caller's RLS applies (anon sees active products only).
-- ---------------------------------------------------------------------------
create or replace view public.product_catalog
with (security_invoker = true)
as
select
  p.id, p.slug, p.name, p.brand, p.category_id, p.description, p.mrp, p.price, p.discount,
  p.featured, p.active, p.images, p.attributes, p.specifications, p.tags,
  p.rating, p.review_count, p.sold, p.created_at, p.updated_at,
  c.slug as category_slug,
  c.name as category_name,
  public.category_filter_group(p.category_id) as filter_group,
  coalesce(v.stock, 0)::integer as stock,
  coalesce(v.stock, 0) > 0 as in_stock,
  coalesce(v.variants, '[]'::jsonb) as variants,
  lower(concat_ws(' ', p.name, p.brand, c.name, array_to_string(p.tags, ' '))) as search_text,
  lower(concat_ws(' ', p.name, p.brand, array_to_string(p.tags, ' '), (
    select string_agg(t.val, ' ')
    from jsonb_each(p.attributes) e,
         lateral jsonb_array_elements_text(case jsonb_typeof(e.value) when 'array' then e.value else jsonb_build_array(e.value) end) as t(val)
  ))) as within_text
from public.products p
join public.categories c on c.id = p.category_id
left join lateral (
  select
    sum(pv.stock) as stock,
    jsonb_agg(jsonb_build_object('id', pv.id, 'sku', pv.sku, 'color', pv.color, 'size', pv.size, 'stock', pv.stock) order by pv.created_at, pv.sku) as variants
  from public.product_variants pv
  where pv.product_id = p.id
) v on true;

grant select on public.product_catalog to anon, authenticated;

-- Attribute values as a text set, whether stored as a scalar or an array.
create or replace function private.attr_values(p_value jsonb)
returns setof text
language sql
immutable
set search_path = ''
as $$
  select jsonb_array_elements_text(
    case jsonb_typeof(coalesce(p_value, '[]'::jsonb))
      when 'array' then coalesce(p_value, '[]'::jsonb)
      when 'null' then '[]'::jsonb
      else jsonb_build_array(p_value)
    end);
$$;

-- Storefront matching shared by search_products and product_filter_options.
-- Only active products are returned, even for admins.
create or replace function public.catalog_matches(p_params jsonb default '{}'::jsonb)
returns setof public.product_catalog
language sql
stable
set search_path = ''
as $$
  with params as (
    select
      nullif(p_params ->> 'categorySlug', '') as slug,
      lower(btrim(coalesce(p_params ->> 'q', ''))) as q,
      lower(btrim(coalesce(p_params ->> 'within', ''))) as within,
      coalesce(p_params -> 'filters', '{}'::jsonb) as f
  )
  select pc.*
  from public.product_catalog pc, params
  where pc.active
    and (params.slug is null or pc.category_id in (select public.category_subtree_ids(params.slug)))
    and (params.q = '' or not exists (
      select 1 from regexp_split_to_table(params.q, '\s+') tok where tok <> '' and position(tok in pc.search_text) = 0))
    and (params.within = '' or not exists (
      select 1 from regexp_split_to_table(params.within, '\s+') tok where tok <> '' and position(tok in pc.within_text) = 0))
    and (params.f ->> 'minPrice' is null or pc.price >= (params.f ->> 'minPrice')::numeric)
    and (params.f ->> 'maxPrice' is null or pc.price <= (params.f ->> 'maxPrice')::numeric)
    and (coalesce(jsonb_array_length(case jsonb_typeof(params.f -> 'brand') when 'array' then params.f -> 'brand' end), 0) = 0
         or pc.brand in (select jsonb_array_elements_text(params.f -> 'brand')))
    and (params.f ->> 'rating' is null or pc.rating >= (params.f ->> 'rating')::numeric)
    and (params.f ->> 'discount' is null or pc.discount >= (params.f ->> 'discount')::numeric)
    and (coalesce(params.f ->> 'stock', '') <> 'in' or pc.in_stock)
    and (coalesce(params.f ->> 'stock', '') <> 'out' or not pc.in_stock)
    and not exists (
      select 1
      from jsonb_each(case jsonb_typeof(params.f -> 'attrs') when 'object' then params.f -> 'attrs' else '{}'::jsonb end) a(key, wanted)
      where jsonb_typeof(a.wanted) = 'array' and jsonb_array_length(a.wanted) > 0
        and not exists (
          select 1 from jsonb_array_elements_text(a.wanted) w
          where w in (select private.attr_values(pc.attributes -> a.key))))
$$;

-- Paged storefront listing. Same parameters as productService.list() in the frontend.
-- Returns { items: [catalog rows], total, page, pageSize, totalPages }.
create or replace function public.search_products(p_params jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_sort  text := coalesce(p_params ->> 'sort', 'popularity');
  v_size  integer := least(60, greatest(1, coalesce((p_params ->> 'pageSize')::integer, 12)));
  v_page  integer := greatest(1, coalesce((p_params ->> 'page')::integer, 1));
  v_total integer;
  v_pages integer;
  v_items jsonb;
begin
  select count(*) into v_total from public.catalog_matches(p_params);
  v_pages := greatest(1, ceil(v_total::numeric / v_size)::integer);
  v_page := least(v_page, v_pages);

  select coalesce(jsonb_agg(to_jsonb(r) - 'search_text' - 'within_text' order by r.ord), '[]'::jsonb)
  into v_items
  from (
    select m.*, row_number() over (order by
      case when v_sort = 'price-asc'  then m.price end asc,
      case when v_sort = 'price-desc' then m.price end desc,
      case when v_sort = 'rating'     then m.rating end desc,
      case when v_sort = 'rating'     then m.review_count end desc,
      case when v_sort = 'newest'     then m.created_at end desc,
      case when v_sort = 'discount'   then m.discount end desc,
      m.sold desc, m.id) as ord
    from public.catalog_matches(p_params) m
    order by ord
    offset (v_page - 1) * v_size
    limit v_size
  ) r;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'pageSize', v_size, 'totalPages', v_pages);
end;
$$;

-- Data for the filter sidebar. p_keys are the attribute keys of the category's filter group
-- (from src/config/filterConfig.js). Returns raw counts; the client sorts and adds fixed options.
create or replace function public.product_filter_options(p_category_slug text default null, p_q text default '', p_keys text[] default '{}')
returns jsonb
language sql
stable
set search_path = ''
as $$
  with scope as (
    select * from public.catalog_matches(jsonb_build_object('categorySlug', p_category_slug, 'q', coalesce(p_q, '')))
  )
  select jsonb_build_object(
    'groupKey', (select public.category_filter_group(c.id) from public.categories c where c.slug = p_category_slug),
    'brands', coalesce((select jsonb_agg(jsonb_build_object('value', brand, 'count', n) order by brand)
                        from (select brand, count(*) as n from scope group by brand) b), '[]'::jsonb),
    'attrs', coalesce((select jsonb_object_agg(k.key, coalesce((
                select jsonb_agg(jsonb_build_object('value', val, 'count', n) order by val)
                from (select val, count(*) as n
                      from scope s, lateral private.attr_values(s.attributes -> k.key) as val
                      group by val) x), '[]'::jsonb))
              from unnest(p_keys) as k(key)), '{}'::jsonb),
    'price', jsonb_build_object(
      'min', coalesce((select floor(min(price)) from scope), 0),
      'max', coalesce((select ceil(max(price)) from scope), 0))
  );
$$;

-- ---------------------------------------------------------------------------
-- Order workflow
-- ---------------------------------------------------------------------------
create or replace function private.status_note(p_status public.order_status)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_status
    when 'Pending'    then 'Order placed. Waiting for confirmation.'
    when 'Confirmed'  then 'Seller confirmed your order.'
    when 'Processing' then 'Your items are being packed.'
    when 'Shipped'    then 'Order handed to the delivery partner.'
    when 'Delivered'  then 'Order delivered successfully.'
    when 'Cancelled'  then 'Order was cancelled.'
  end;
$$;

-- Places an order for the signed-in customer.
-- p_items:   [{ "variantId": uuid, "qty": int }]   (prices from the client are ignored)
-- p_address: { name, phone, line1, line2, city, state, pincode }
-- Returns the new order id (e.g. "LW1022").
create or replace function public.place_order(p_items jsonb, p_address jsonb, p_payment_method text default 'Cash on Delivery')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_profile   public.profiles;
  v_settings  public.store_settings;
  v_line      record;
  v_row       record;
  v_lines     jsonb := '[]'::jsonb;
  v_count     integer := 0;
  v_mrp       numeric(12,2) := 0;
  v_sub       numeric(12,2) := 0;
  v_delivery  numeric(12,2);
  v_total     numeric(12,2);
  v_order_id  text;
  v_addr      jsonb;
begin
  if v_uid is null then
    raise exception 'Please sign in to place an order' using errcode = '28000';
  end if;
  select * into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status = 'Suspended' then
    raise exception 'This account has been suspended. Contact support.' using errcode = '42501';
  end if;
  if v_profile.role = 'admin' then
    raise exception 'Admin accounts cannot place orders' using errcode = '42501';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many items in one order' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_items) e
             where coalesce(e ->> 'variantId', '') !~ '^[0-9a-fA-F-]{36}$'
                or coalesce(e ->> 'qty', '') !~ '^[0-9]{1,3}$') then
    raise exception 'Some items in your cart are invalid. Please refresh your cart.' using errcode = '22023';
  end if;

  if p_payment_method is distinct from 'Cash on Delivery' then
    raise exception 'This payment method is not available yet' using errcode = '22023';
  end if;

  v_addr := jsonb_build_object(
    'name', btrim(coalesce(p_address ->> 'name', '')),
    'phone', btrim(coalesce(p_address ->> 'phone', '')),
    'line1', btrim(coalesce(p_address ->> 'line1', '')),
    'line2', btrim(coalesce(p_address ->> 'line2', '')),
    'city', btrim(coalesce(p_address ->> 'city', '')),
    'state', btrim(coalesce(p_address ->> 'state', '')),
    'pincode', btrim(coalesce(p_address ->> 'pincode', '')));
  if v_addr ->> 'name' = '' or v_addr ->> 'line1' = '' or v_addr ->> 'city' = '' or v_addr ->> 'state' = ''
     or v_addr ->> 'phone' !~ '^[6-9][0-9]{9}$' or v_addr ->> 'pincode' !~ '^[1-9][0-9]{5}$' then
    raise exception 'Please enter a complete delivery address' using errcode = '22023';
  end if;

  select * into v_settings from public.store_settings where id;

  -- Merge duplicate lines, then lock each variant row in a fixed order (prevents deadlocks).
  for v_line in
    select (e ->> 'variantId')::uuid as variant_id, sum((e ->> 'qty')::integer)::integer as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    select pv.id as variant_id, pv.color, pv.size, pv.stock, p.id as product_id, p.slug, p.name, p.brand,
           p.images[1] as image, p.price, p.mrp, p.active
    into v_row
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where pv.id = v_line.variant_id
    for update of pv;

    if not found or not v_row.active then
      raise exception '%', coalesce(v_row.name, 'An item in your cart') || ' is no longer available' using errcode = 'P0001';
    end if;
    if v_line.qty < 1 or v_line.qty > 10 then
      raise exception 'You can order between 1 and 10 units of %', v_row.name using errcode = '22023';
    end if;
    if v_row.stock < v_line.qty then
      raise exception '% (%) has only % unit(s) left', v_row.name,
        concat_ws(', ', nullif(v_row.color, ''), nullif(v_row.size, '')), v_row.stock using errcode = 'P0001';
    end if;

    v_lines := v_lines || jsonb_build_object(
      'product_id', v_row.product_id, 'variant_id', v_row.variant_id, 'slug', v_row.slug, 'name', v_row.name,
      'brand', v_row.brand, 'image', coalesce(v_row.image, ''), 'color', v_row.color, 'size', v_row.size,
      'qty', v_line.qty, 'price', v_row.price, 'mrp', v_row.mrp);
    v_count := v_count + v_line.qty;
    v_mrp := v_mrp + v_row.mrp * v_line.qty;
    v_sub := v_sub + v_row.price * v_line.qty;
  end loop;

  v_delivery := case when v_sub >= v_settings.free_delivery_above then 0 else v_settings.delivery_charge end;
  v_total := v_sub + v_delivery;

  if not v_settings.cod_enabled then
    raise exception 'Cash on Delivery is currently unavailable' using errcode = 'P0001';
  end if;
  if v_total > v_settings.cod_limit then
    raise exception 'Cash on Delivery is available up to ₹%', to_char(v_settings.cod_limit, 'FM999999999') using errcode = 'P0001';
  end if;

  insert into public.orders (user_id, customer_name, customer_email, customer_phone, shipping_address,
                             item_count, mrp_total, discount, subtotal, delivery, total, payment_method)
  values (v_uid, coalesce(nullif(v_profile.name, ''), v_addr ->> 'name'), v_profile.email,
          coalesce(nullif(v_profile.phone, ''), v_addr ->> 'phone'), v_addr,
          v_count, v_mrp, v_mrp - v_sub, v_sub, v_delivery, v_total, p_payment_method)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, variant_id, slug, name, brand, image, color, size, qty, price, mrp)
  select v_order_id, l.product_id, l.variant_id, l.slug, l.name, l.brand, l.image, l.color, l.size, l.qty, l.price, l.mrp
  from jsonb_to_recordset(v_lines) as l(product_id uuid, variant_id uuid, slug text, name text, brand text, image text,
                                        color text, size text, qty integer, price numeric, mrp numeric);

  update public.product_variants pv set stock = pv.stock - l.qty
  from jsonb_to_recordset(v_lines) as l(variant_id uuid, qty integer)
  where pv.id = l.variant_id;

  update public.products p set sold = p.sold + s.qty
  from (select l.product_id, sum(l.qty) as qty from jsonb_to_recordset(v_lines) as l(product_id uuid, qty integer) group by 1) s
  where p.id = s.product_id;

  insert into public.order_status_history (order_id, status, note, changed_by)
  values (v_order_id, 'Pending', private.status_note('Pending'), v_uid);

  update public.profiles set last_active_at = now() where id = v_uid;
  return v_order_id;
end;
$$;

-- Shared status change. Statuses only move forward; Cancelled restocks the items.
create or replace function private.apply_order_status(p_order_id text, p_status public.order_status, p_actor uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_steps public.order_status[] := array['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered']::public.order_status[];
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if v_order.status = p_status then
    return v_order.id;
  end if;
  if v_order.status = 'Cancelled' then
    raise exception 'A cancelled order cannot be changed' using errcode = 'P0001';
  end if;
  if v_order.status = 'Delivered' then
    raise exception 'A delivered order cannot be changed' using errcode = 'P0001';
  end if;
  if p_status <> 'Cancelled' and array_position(v_steps, p_status) < array_position(v_steps, v_order.status) then
    raise exception 'An order cannot move back from % to %', v_order.status, p_status using errcode = 'P0001';
  end if;

  if p_status = 'Cancelled' then
    update public.product_variants pv set stock = pv.stock + oi.qty
    from (select variant_id, sum(qty) as qty from public.order_items where order_id = p_order_id and variant_id is not null group by 1) oi
    where pv.id = oi.variant_id;
    update public.products p set sold = greatest(0, p.sold - oi.qty)
    from (select product_id, sum(qty) as qty from public.order_items where order_id = p_order_id and product_id is not null group by 1) oi
    where p.id = oi.product_id;
  end if;

  update public.orders set
    status = p_status,
    payment_status = case
      when p_status = 'Delivered' then 'Paid'::public.payment_status
      when p_status = 'Cancelled' and v_order.payment_status = 'Paid' then 'Refunded'::public.payment_status
      when p_status = 'Cancelled' then 'Cancelled'::public.payment_status
      else v_order.payment_status end
  where id = p_order_id;

  insert into public.order_status_history (order_id, status, note, changed_by)
  values (p_order_id, p_status, private.status_note(p_status), p_actor);
  return p_order_id;
end;
$$;

-- Customer cancels their own order while it is Pending or Confirmed.
create or replace function public.cancel_my_order(p_order_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.order_status;
begin
  select status into v_status from public.orders where id = p_order_id and user_id = auth.uid();
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if v_status not in ('Pending', 'Confirmed') then
    raise exception 'This order can no longer be cancelled' using errcode = 'P0001';
  end if;
  return private.apply_order_status(p_order_id, 'Cancelled', auth.uid());
end;
$$;

-- Admin moves an order to a new status.
create or replace function public.admin_update_order_status(p_order_id text, p_status text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_status not in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled') then
    raise exception 'Unknown order status' using errcode = '22023';
  end if;
  return private.apply_order_status(p_order_id, p_status::public.order_status, auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: products
-- ---------------------------------------------------------------------------

-- Creates (p_product_id null) or updates a product and replaces its variant list in one transaction.
-- p_data uses the frontend's camelCase field names:
-- { name, slug, brand, categoryId, description, mrp, price, featured, active, images[], attributes{},
--   specifications{}, tags[], variants: [{ id?, sku?, color, size, stock }] }
-- Variants with an id that belongs to this product are updated; others are inserted; missing ones are deleted.
create or replace function public.admin_save_product(p_product_id uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id      uuid := p_product_id;
  v_name    text := btrim(coalesce(p_data ->> 'name', ''));
  v_slug    text := btrim(coalesce(p_data ->> 'slug', ''));
  v_mrp     numeric;
  v_price   numeric;
  v_cat     uuid;
  v_images  text[];
  v_keep    uuid[];
  v_var     jsonb;
  v_i       integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if v_name = '' then raise exception 'Product name is required' using errcode = '22023'; end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Product slug is required (lowercase letters, numbers and dashes)' using errcode = '22023'; end if;
  begin
    v_mrp := (p_data ->> 'mrp')::numeric;
    v_price := (p_data ->> 'price')::numeric;
  exception when others then
    raise exception 'Enter valid prices' using errcode = '22023';
  end;
  if v_mrp is null or v_price is null or v_mrp <= 0 or v_price <= 0 then raise exception 'Enter valid prices' using errcode = '22023'; end if;
  if v_price > v_mrp then raise exception 'Selling price cannot be higher than the original price' using errcode = '22023'; end if;
  if coalesce(p_data ->> 'categoryId', '') !~ '^[0-9a-fA-F-]{36}$' then raise exception 'Select a category' using errcode = '22023'; end if;
  v_cat := (p_data ->> 'categoryId')::uuid;
  if not exists (select 1 from public.categories where id = v_cat) then raise exception 'Select a category' using errcode = '22023'; end if;
  if jsonb_typeof(p_data -> 'variants') is distinct from 'array' or jsonb_array_length(p_data -> 'variants') = 0 then
    raise exception 'Add at least one variant' using errcode = '22023';
  end if;
  if jsonb_typeof(p_data -> 'images') is distinct from 'array' or jsonb_array_length(p_data -> 'images') = 0 then
    raise exception 'Add at least one product image' using errcode = '22023';
  end if;
  select array_agg(x) into v_images from jsonb_array_elements_text(p_data -> 'images') x;
  if exists (select 1 from unnest(v_images) u where u !~ '^https?://' or char_length(u) > 2048) then
    raise exception 'Images must be uploaded web addresses (https://...)' using errcode = '22023';
  end if;
  if exists (select 1 from public.products where slug = v_slug and id is distinct from v_id) then
    raise exception 'This slug is already used by another product' using errcode = '23505';
  end if;

  if v_id is null then
    insert into public.products (slug, name, brand, category_id, description, mrp, price, featured, active, images, attributes, specifications, tags)
    values (v_slug, v_name, coalesce(nullif(btrim(p_data ->> 'brand'), ''), 'Generic'), v_cat, btrim(coalesce(p_data ->> 'description', '')),
            v_mrp, v_price, coalesce((p_data ->> 'featured')::boolean, false), coalesce((p_data ->> 'active')::boolean, true), v_images,
            coalesce(case jsonb_typeof(p_data -> 'attributes') when 'object' then p_data -> 'attributes' end, '{}'::jsonb),
            coalesce(case jsonb_typeof(p_data -> 'specifications') when 'object' then p_data -> 'specifications' end, '{}'::jsonb),
            coalesce((select array_agg(t) from jsonb_array_elements_text(case jsonb_typeof(p_data -> 'tags') when 'array' then p_data -> 'tags' else '[]'::jsonb end) t), '{}'))
    returning id into v_id;
  else
    update public.products set
      slug = v_slug, name = v_name, brand = coalesce(nullif(btrim(p_data ->> 'brand'), ''), 'Generic'), category_id = v_cat,
      description = btrim(coalesce(p_data ->> 'description', '')), mrp = v_mrp, price = v_price,
      featured = coalesce((p_data ->> 'featured')::boolean, false), active = coalesce((p_data ->> 'active')::boolean, true), images = v_images,
      attributes = coalesce(case jsonb_typeof(p_data -> 'attributes') when 'object' then p_data -> 'attributes' end, '{}'::jsonb),
      specifications = coalesce(case jsonb_typeof(p_data -> 'specifications') when 'object' then p_data -> 'specifications' end, '{}'::jsonb),
      tags = case when p_data ? 'tags' then coalesce((select array_agg(t) from jsonb_array_elements_text(case jsonb_typeof(p_data -> 'tags') when 'array' then p_data -> 'tags' else '[]'::jsonb end) t), '{}') else tags end
    where id = v_id;
    if not found then raise exception 'Product not found' using errcode = 'P0002'; end if;
  end if;

  -- Variants: delete the ones that were removed, then update or insert the rest.
  select coalesce(array_agg((e ->> 'id')::uuid), '{}') into v_keep
  from jsonb_array_elements(p_data -> 'variants') e
  where coalesce(e ->> 'id', '') ~ '^[0-9a-fA-F-]{36}$';
  delete from public.product_variants where product_id = v_id and not (id = any (v_keep));

  for v_var in select * from jsonb_array_elements(p_data -> 'variants') loop
    v_i := v_i + 1;
    if coalesce(v_var ->> 'stock', '0') !~ '^[0-9]+$' then
      raise exception 'Stock must be a whole number, zero or more' using errcode = '22023';
    end if;
    if coalesce(v_var ->> 'id', '') ~ '^[0-9a-fA-F-]{36}$'
       and exists (select 1 from public.product_variants where id = (v_var ->> 'id')::uuid and product_id = v_id) then
      update public.product_variants set
        sku = coalesce(nullif(btrim(v_var ->> 'sku'), ''), sku),
        color = btrim(coalesce(v_var ->> 'color', '')),
        size = btrim(coalesce(v_var ->> 'size', '')),
        stock = (v_var ->> 'stock')::integer
      where id = (v_var ->> 'id')::uuid;
    else
      insert into public.product_variants (product_id, sku, color, size, stock)
      values (v_id,
              coalesce(nullif(btrim(v_var ->> 'sku'), ''), upper('LW-' || left(replace(v_slug, '-', ''), 6) || '-' || substr(md5(random()::text), 1, 6))),
              btrim(coalesce(v_var ->> 'color', '')), btrim(coalesce(v_var ->> 'size', '')), coalesce((v_var ->> 'stock')::integer, 0));
    end if;
  end loop;

  return v_id;
exception
  when unique_violation then
    if sqlerrm like '%sku%' then raise exception 'A variant SKU is already used by another product' using errcode = '23505'; end if;
    if sqlerrm like '%option%' then raise exception 'Two variants have the same colour and option' using errcode = '23505'; end if;
    raise;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: customers and dashboard
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_customer_status(p_user_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_status not in ('Active', 'Inactive', 'Suspended') then
    raise exception 'Unknown account status' using errcode = '22023';
  end if;
  update public.profiles set status = p_status::public.account_status where id = p_user_id and role = 'customer';
  if not found then
    raise exception 'Customer not found' using errcode = 'P0002';
  end if;
  return true;
end;
$$;

-- Customers with order totals. security_invoker: only admins see other people's rows.
create or replace view public.customer_summaries
with (security_invoker = true)
as
select
  pr.id, pr.name, pr.email, pr.phone, pr.role, pr.status, pr.provider, pr.prefs, pr.created_at, pr.last_active_at,
  count(o.id)::integer as total_orders,
  coalesce(sum(o.total) filter (where o.status <> 'Cancelled'), 0)::numeric(12,2) as total_spent
from public.profiles pr
left join public.orders o on o.user_id = pr.id
where pr.role = 'customer'
group by pr.id;

grant select on public.customer_summaries to authenticated;

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'totalProducts', (select count(*) from public.products),
    'activeProducts', (select count(*) from public.products where active),
    'totalCustomers', (select count(*) from public.profiles where role = 'customer'),
    'activeCustomers', (select count(*) from public.profiles where role = 'customer' and status = 'Active'),
    'totalOrders', (select count(*) from public.orders),
    'pendingOrders', (select count(*) from public.orders where status = 'Pending'),
    'deliveredOrders', (select count(*) from public.orders where status = 'Delivered'),
    'outOfStock', (select count(*) from public.products p
                   where not exists (select 1 from public.product_variants v where v.product_id = p.id and v.stock > 0)),
    'revenue', (select coalesce(sum(total), 0) from public.orders where status <> 'Cancelled')
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Reviews: force author, mark verified buyers, keep product rating in sync.
-- ---------------------------------------------------------------------------
create or replace function private.review_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.user_id := auth.uid();
    end if;
    new.author_name := coalesce(nullif(btrim(new.author_name), ''),
                               (select split_part(name, ' ', 1) || coalesce(' ' || left(nullif(split_part(name, ' ', 2), ''), 1) || '.', '')
                                from public.profiles where id = new.user_id), 'Customer');
    new.verified := exists (
      select 1 from public.orders o join public.order_items oi on oi.order_id = o.id
      where o.user_id = new.user_id and o.status = 'Delivered' and oi.product_id = new.product_id);
  end if;
  return new;
end;
$$;

create trigger reviews_before_insert before insert on public.reviews
  for each row execute function private.review_before_write();

create or replace function private.refresh_product_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p set
    rating = coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r where r.product_id = v_product), 0),
    review_count = (select count(*) from public.reviews r where r.product_id = v_product)
  where p.id = v_product;
  return null;
end;
$$;

create trigger reviews_after_change after insert or update of rating or delete on public.reviews
  for each row execute function private.refresh_product_rating();

-- ---------------------------------------------------------------------------
-- Execute privileges. Admin functions still check is_admin() inside.
-- ---------------------------------------------------------------------------
revoke execute on function public.place_order(jsonb, jsonb, text) from public, anon;
revoke execute on function public.cancel_my_order(text) from public, anon;
revoke execute on function public.admin_update_order_status(text, text) from public, anon;
revoke execute on function public.admin_save_product(uuid, jsonb) from public, anon;
revoke execute on function public.admin_set_customer_status(uuid, text) from public, anon;
revoke execute on function public.admin_dashboard_stats() from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_email_change() from public, anon, authenticated;

grant execute on function public.place_order(jsonb, jsonb, text) to authenticated;
grant execute on function public.cancel_my_order(text) to authenticated;
grant execute on function public.admin_update_order_status(text, text) to authenticated;
grant execute on function public.admin_save_product(uuid, jsonb) to authenticated;
grant execute on function public.admin_set_customer_status(uuid, text) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.search_products(jsonb) to anon, authenticated;
grant execute on function public.catalog_matches(jsonb) to anon, authenticated;
grant execute on function public.product_filter_options(text, text, text[]) to anon, authenticated;
grant execute on function public.category_filter_group(uuid) to anon, authenticated;
grant execute on function public.category_subtree_ids(text) to anon, authenticated;
-- `private` is not in the API's exposed schemas. Storefront search (security invoker) needs the
-- pure helper attr_values; nothing else in `private` is executable by API roles.
grant usage on schema private to anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.attr_values(jsonb) to anon, authenticated;
