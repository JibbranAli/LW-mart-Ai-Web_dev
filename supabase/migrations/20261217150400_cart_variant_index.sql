-- Advisor: cart_items.variant_id foreign key had no covering index (PK leads with user_id).
create index if not exists cart_items_variant_idx on public.cart_items (variant_id);
