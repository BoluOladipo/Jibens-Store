alter table public.jibens_products
  add column if not exists gallery_images text[] not null default '{}';

create or replace function public.jibens_save_product_with_gallery(
  p_product jsonb,
  p_variants jsonb,
  p_gallery_images text[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product_id uuid;
begin
  if not (select public.jibens_is_admin()) then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;

  if p_gallery_images is null or coalesce(array_length(p_gallery_images, 1), 0) > 8
     or exists (
       select 1
       from unnest(p_gallery_images) as image_url
       where image_url is null
          or btrim(image_url) = ''
          or char_length(image_url) > 2048
          or image_url !~ '^(https://|/[^/])'
     ) then
    raise exception 'Gallery images must be valid HTTPS or local image URLs (maximum 8).';
  end if;

  v_product_id := public.jibens_save_product(p_product, p_variants);
  update public.jibens_products
    set gallery_images = p_gallery_images, updated_at = now()
    where id = v_product_id;
  return v_product_id;
end;
$$;

revoke all on function public.jibens_save_product_with_gallery(jsonb, jsonb, text[]) from public, anon;
grant execute on function public.jibens_save_product_with_gallery(jsonb, jsonb, text[]) to authenticated;
