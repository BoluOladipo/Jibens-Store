alter table public.jibens_admins enable row level security;
alter table public.jibens_profiles enable row level security;
alter table public.jibens_products enable row level security;
alter table public.jibens_variants enable row level security;
alter table public.jibens_orders enable row level security;
alter table public.jibens_order_items enable row level security;

create policy "jibens products are publicly readable when active"
  on public.jibens_products for select to anon, authenticated using (active);
create policy "jibens admins read all products"
  on public.jibens_products for select to authenticated using ((select public.jibens_is_admin()));
create policy "jibens variants are publicly readable when active"
  on public.jibens_variants for select to anon, authenticated
  using (active and exists (
    select 1 from public.jibens_products p
    where p.id = jibens_variants.product_id and p.active
  ));
create policy "jibens admins read all variants"
  on public.jibens_variants for select to authenticated using ((select public.jibens_is_admin()));

create policy "jibens profile owner reads own"
  on public.jibens_profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.jibens_is_admin()));
create policy "jibens profile owner inserts own"
  on public.jibens_profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "jibens profile owner updates own"
  on public.jibens_profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "jibens customers and admin read orders"
  on public.jibens_orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.jibens_is_admin()));
create policy "jibens customers and admin read order items"
  on public.jibens_order_items for select to authenticated
  using (exists (
    select 1 from public.jibens_orders o
    where o.id = jibens_order_items.order_id
      and (o.user_id = (select auth.uid()) or (select public.jibens_is_admin()))
  ));

create policy "jibens admins upload product photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'jibens-product-images' and (select public.jibens_is_admin()));
create policy "jibens admins update product photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'jibens-product-images' and (select public.jibens_is_admin()))
  with check (bucket_id = 'jibens-product-images' and (select public.jibens_is_admin()));
create policy "jibens admins delete product photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'jibens-product-images' and (select public.jibens_is_admin()));
create policy "jibens product photos are publicly readable"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'jibens-product-images');
