alter table public.jibens_profiles
  add column if not exists email text not null default '';

update public.jibens_profiles profile
  set email = users.email
  from auth.users users
  where users.id = profile.user_id
    and profile.email = '';

insert into public.jibens_profiles (user_id, email, full_name, phone)
select
  users.id,
  coalesce(users.email, ''),
  left(coalesce(users.raw_user_meta_data->>'full_name', ''), 100),
  left(coalesce(users.raw_user_meta_data->>'phone', ''), 30)
from auth.users users
on conflict (user_id) do nothing;

create or replace function public.jibens_sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.jibens_profiles (user_id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data->>'full_name', ''), 100),
    left(coalesce(new.raw_user_meta_data->>'phone', ''), 30)
  )
  on conflict (user_id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

revoke all on function public.jibens_sync_profile_email() from public, anon, authenticated;

drop trigger if exists jibens_sync_profile_email on auth.users;
create trigger jibens_sync_profile_email
  after insert or update of email on auth.users
  for each row execute function public.jibens_sync_profile_email();

create or replace function public.jibens_validate_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auth_email text;
begin
  if (select auth.uid()) is not null then
    select email into v_auth_email
      from auth.users
      where id = new.user_id;
    if lower(coalesce(new.email, '')) <> lower(coalesce(v_auth_email, '')) then
      raise exception 'Profile email must match the signed-in account.';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.jibens_validate_profile_email() from public, anon, authenticated;

drop trigger if exists jibens_validate_profile_email on public.jibens_profiles;
create trigger jibens_validate_profile_email
  before insert or update of email on public.jibens_profiles
  for each row execute function public.jibens_validate_profile_email();

insert into public.jibens_products
  (id, name, category, description, image_url, active, sort_order)
values
  (
    '11000000-0000-4000-8000-000000000001',
    'Blue Heritage Top',
    'Tops',
    'Sample Jibens top listing added for testing the customer shopping flow.',
    '/jibens-blue-outfit.jpg',
    true,
    1
  ),
  (
    '11000000-0000-4000-8000-000000000002',
    'Blue Tailored Trousers',
    'Trousers',
    'Sample Jibens trousers listing added for testing the customer shopping flow.',
    '/jibens-blue-outfit.jpg',
    true,
    2
  ),
  (
    '11000000-0000-4000-8000-000000000003',
    'Signature Red Two-Piece',
    'Up and Down',
    'Sample Jibens two-piece listing added for testing the customer shopping flow.',
    '/jibens-campaign-hero.jpg',
    true,
    3
  )
on conflict (id) do update
  set name = excluded.name,
      category = excluded.category,
      description = excluded.description,
      image_url = excluded.image_url,
      active = true,
      sort_order = excluded.sort_order,
      updated_at = now();

insert into public.jibens_variants
  (id, product_id, size, color, price_ngn, stock, active)
values
  ('22000000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', 'S', 'Blue', 25000, 3, true),
  ('22000000-0000-4000-8000-000000000002', '11000000-0000-4000-8000-000000000001', 'M', 'Blue', 25000, 3, true),
  ('22000000-0000-4000-8000-000000000003', '11000000-0000-4000-8000-000000000001', 'L', 'Blue', 25000, 3, true),
  ('22000000-0000-4000-8000-000000000004', '11000000-0000-4000-8000-000000000002', 'S', 'Blue', 18000, 3, true),
  ('22000000-0000-4000-8000-000000000005', '11000000-0000-4000-8000-000000000002', 'M', 'Blue', 18000, 3, true),
  ('22000000-0000-4000-8000-000000000006', '11000000-0000-4000-8000-000000000002', 'L', 'Blue', 18000, 3, true),
  ('22000000-0000-4000-8000-000000000007', '11000000-0000-4000-8000-000000000003', 'S', 'Red', 40000, 2, true),
  ('22000000-0000-4000-8000-000000000008', '11000000-0000-4000-8000-000000000003', 'M', 'Red', 40000, 2, true),
  ('22000000-0000-4000-8000-000000000009', '11000000-0000-4000-8000-000000000003', 'L', 'Red', 40000, 2, true)
on conflict (product_id, size, color) do update
  set price_ngn = excluded.price_ngn,
      stock = excluded.stock,
      active = true,
      updated_at = now();
