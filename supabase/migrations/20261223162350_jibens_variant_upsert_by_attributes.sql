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
    if btrim(coalesce(v_variant->>'size', '')) = ''
       or char_length(v_variant->>'size') > 24
       or btrim(coalesce(v_variant->>'color', '')) = ''
       or char_length(v_variant->>'color') > 40
       or (v_variant->>'price_ngn') !~ '^[1-9][0-9]{0,11}$'
       or (v_variant->>'stock') !~ '^[0-9]{1,9}$' then
      raise exception 'Invalid size, colour, price or stock.';
    end if;

    v_variant_id := nullif(v_variant->>'id', '')::uuid;
    if v_variant_id is not null then
      update public.jibens_variants
        set product_id = v_product_id,
            size = btrim(v_variant->>'size'),
            color = btrim(v_variant->>'color'),
            price_ngn = (v_variant->>'price_ngn')::bigint,
            stock = (v_variant->>'stock')::integer,
            active = true,
            updated_at = now()
        where id = v_variant_id and product_id = v_product_id;
      if found then
        continue;
      end if;
    end if;

    insert into public.jibens_variants
      (id, product_id, size, color, price_ngn, stock, active, updated_at)
    values
      (coalesce(v_variant_id, gen_random_uuid()),
       v_product_id, btrim(v_variant->>'size'), btrim(v_variant->>'color'),
       (v_variant->>'price_ngn')::bigint, (v_variant->>'stock')::integer, true, now())
    on conflict (product_id, size, color) do update
      set price_ngn = excluded.price_ngn,
          stock = excluded.stock,
          active = true,
          updated_at = now();
  end loop;

  return v_product_id;
end;
$$;

revoke all on function public.jibens_save_product(jsonb, jsonb) from public, anon;
grant execute on function public.jibens_save_product(jsonb, jsonb) to authenticated;
