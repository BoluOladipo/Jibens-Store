create table public.jibens_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.jibens_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jibens_products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  category text not null check (category in ('Tops', 'Trousers', 'Up and Down')),
  description text not null default '',
  image_url text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jibens_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.jibens_products(id),
  size text not null check (char_length(size) between 1 and 24),
  color text not null default 'Default' check (char_length(color) between 1 and 40),
  price_ngn bigint not null check (price_ngn > 0),
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, color)
);

create table public.jibens_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  customer_email text not null,
  customer_phone text not null check (char_length(customer_phone) between 5 and 30),
  fulfilment text not null check (fulfilment in ('Delivery', 'Pickup')),
  delivery_location text not null default '',
  items_subtotal_ngn bigint not null default 0 check (items_subtotal_ngn >= 0),
  payment_status text not null default 'Awaiting payment'
    check (payment_status in ('Awaiting payment', 'Confirmed', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jibens_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.jibens_orders(id),
  variant_id uuid not null,
  product_name text not null,
  size text not null,
  color text not null,
  quantity integer not null check (quantity between 1 and 20),
  unit_price_ngn bigint not null check (unit_price_ngn > 0),
  created_at timestamptz not null default now()
);

create index jibens_variants_product_id_idx on public.jibens_variants(product_id);
create index jibens_orders_user_created_idx on public.jibens_orders(user_id, created_at desc);
create index jibens_order_items_order_id_idx on public.jibens_order_items(order_id);

create or replace function public.jibens_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.jibens_admins where user_id = (select auth.uid())
  );
$$;

create or replace function public.jibens_place_order(
  p_items jsonb,
  p_fulfilment text,
  p_location text,
  p_customer_name text,
  p_customer_phone text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text := coalesce((select auth.jwt()->>'email'), '');
  v_order_id uuid;
  v_order_number text;
  v_item jsonb;
  v_variant public.jibens_variants%rowtype;
  v_product public.jibens_products%rowtype;
  v_variant_id uuid;
  v_quantity integer;
  v_subtotal bigint := 0;
begin
  if v_user_id is null then
    raise exception 'Sign in before placing an order.' using errcode = '28000';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 20
     or p_fulfilment not in ('Delivery', 'Pickup')
     or btrim(coalesce(p_customer_name, '')) = ''
     or char_length(p_customer_name) > 100
     or char_length(p_customer_phone) not between 5 and 30
     or v_email = '' then
    raise exception 'Invalid checkout details.';
  end if;
  if p_fulfilment = 'Delivery' and btrim(coalesce(p_location, '')) = '' then
    raise exception 'Enter your delivery location.';
  end if;

  v_order_id := gen_random_uuid();
  v_order_number := 'JB-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(v_order_id::text, '-', ''), 1, 6));

  insert into public.jibens_orders
    (id, order_number, user_id, customer_name, customer_email, customer_phone, fulfilment, delivery_location)
  values
    (v_order_id, v_order_number, v_user_id, btrim(p_customer_name), v_email,
     btrim(p_customer_phone), p_fulfilment,
     case when p_fulfilment = 'Delivery' then btrim(p_location) else '' end);

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_variant_id := (v_item->>'variant_id')::uuid;
    if (v_item->>'quantity') !~ '^[1-9][0-9]{0,1}$' then
      raise exception 'Invalid item quantity.';
    end if;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity > 20 then
      raise exception 'Order quantity exceeds the limit.';
    end if;

    select * into v_variant
      from public.jibens_variants
      where id = v_variant_id and active
      for update;
    if not found or v_variant.stock < v_quantity then
      raise exception 'An item is no longer available in the requested quantity.';
    end if;
    select * into v_product
      from public.jibens_products
      where id = v_variant.product_id and active;
    if not found then
      raise exception 'An item is no longer available.';
    end if;

    update public.jibens_variants
      set stock = stock - v_quantity, updated_at = now()
      where id = v_variant.id;
    v_subtotal := v_subtotal + v_variant.price_ngn * v_quantity;
    insert into public.jibens_order_items
      (order_id, variant_id, product_name, size, color, quantity, unit_price_ngn)
    values
      (v_order_id, v_variant.id, v_product.name, v_variant.size, v_variant.color,
       v_quantity, v_variant.price_ngn);
  end loop;

  update public.jibens_orders
    set items_subtotal_ngn = v_subtotal
    where id = v_order_id;
  return v_order_id;
end;
$$;

create or replace function public.jibens_save_product(p_product jsonb, p_variants jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product_id uuid;
  v_variant jsonb;
  v_variant_id uuid;
  v_name text;
  v_category text;
  v_description text;
  v_image_url text;
begin
  if not (select public.jibens_is_admin()) then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;
  if p_product is null or p_variants is null
     or jsonb_typeof(p_product) <> 'object' or jsonb_typeof(p_variants) <> 'array'
     or jsonb_array_length(p_variants) < 1 or jsonb_array_length(p_variants) > 48 then
    raise exception 'Invalid product or variant data.';
  end if;

  v_product_id := coalesce(nullif(p_product->>'id', '')::uuid, gen_random_uuid());
  v_name := btrim(p_product->>'name');
  v_category := p_product->>'category';
  v_description := coalesce(p_product->>'description', '');
  v_image_url := coalesce(p_product->>'image_url', '');

  if v_name is null or char_length(v_name) not between 1 and 100
     or v_category not in ('Tops', 'Trousers', 'Up and Down')
     or char_length(v_description) > 2000
     or char_length(v_image_url) > 2048 then
    raise exception 'Invalid product details.';
  end if;

  insert into public.jibens_products (id, name, category, description, image_url, active, updated_at)
  values (v_product_id, v_name, v_category, v_description, v_image_url, true, now())
  on conflict (id) do update
    set name = excluded.name,
        category = excluded.category,
        description = excluded.description,
        image_url = excluded.image_url,
        active = true,
        updated_at = now();

  update public.jibens_variants
    set active = false, updated_at = now()
    where product_id = v_product_id;

  for v_variant in select value from jsonb_array_elements(p_variants)
  loop
    v_variant_id := coalesce(nullif(v_variant->>'id', '')::uuid, gen_random_uuid());
    if btrim(coalesce(v_variant->>'size', '')) = ''
       or char_length(v_variant->>'size') > 24
       or btrim(coalesce(v_variant->>'color', '')) = ''
       or char_length(v_variant->>'color') > 40
       or (v_variant->>'price_ngn') !~ '^[1-9][0-9]{0,11}$'
       or (v_variant->>'stock') !~ '^[0-9]{1,9}$' then
      raise exception 'Invalid size, colour, price or stock.';
    end if;
    insert into public.jibens_variants
      (id, product_id, size, color, price_ngn, stock, active, updated_at)
    values
      (v_variant_id, v_product_id, btrim(v_variant->>'size'), btrim(v_variant->>'color'),
       (v_variant->>'price_ngn')::bigint, (v_variant->>'stock')::integer, true, now())
    on conflict (id) do update
      set product_id = excluded.product_id,
          size = excluded.size,
          color = excluded.color,
          price_ngn = excluded.price_ngn,
          stock = excluded.stock,
          active = true,
          updated_at = now();
  end loop;

  return v_product_id;
end;
$$;

create or replace function public.jibens_remove_product(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (select public.jibens_is_admin()) then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;
  update public.jibens_products
    set active = false, updated_at = now()
    where id = p_product_id;
  update public.jibens_variants
    set active = false, updated_at = now()
    where product_id = p_product_id;
end;
$$;

create or replace function public.jibens_set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_status text;
begin
  if not (select public.jibens_is_admin()) then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;
  if p_status not in ('Confirmed', 'Cancelled') then
    raise exception 'Invalid order status.';
  end if;

  select payment_status into v_current_status
    from public.jibens_orders
    where id = p_order_id
    for update;
  if not found or v_current_status <> 'Awaiting payment' then
    raise exception 'Only awaiting-payment orders can be updated.';
  end if;

  if p_status = 'Cancelled' then
    update public.jibens_variants v
      set stock = v.stock + oi.quantity, updated_at = now()
      from public.jibens_order_items oi
      where oi.order_id = p_order_id and oi.variant_id = v.id;
  end if;

  update public.jibens_orders
    set payment_status = p_status, updated_at = now()
    where id = p_order_id;
end;
$$;

insert into storage.buckets (id, name, public)
values ('jibens-product-images', 'jibens-product-images', true)
on conflict (id) do nothing;
