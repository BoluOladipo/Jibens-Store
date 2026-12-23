revoke all on public.jibens_admins, public.jibens_profiles, public.jibens_products,
  public.jibens_variants, public.jibens_orders, public.jibens_order_items
  from anon, authenticated;

grant select on public.jibens_products, public.jibens_variants to anon, authenticated;
grant select, insert, update on public.jibens_profiles to authenticated;
grant select on public.jibens_orders, public.jibens_order_items to authenticated;

revoke all on function public.jibens_is_admin() from public, anon;
revoke all on function public.jibens_place_order(jsonb, text, text, text, text) from public, anon;
revoke all on function public.jibens_save_product(jsonb, jsonb) from public, anon;
revoke all on function public.jibens_remove_product(uuid) from public, anon;
revoke all on function public.jibens_set_order_status(uuid, text) from public, anon;
grant execute on function public.jibens_is_admin() to authenticated;
grant execute on function public.jibens_place_order(jsonb, text, text, text, text) to authenticated;
grant execute on function public.jibens_save_product(jsonb, jsonb) to authenticated;
grant execute on function public.jibens_remove_product(uuid) to authenticated;
grant execute on function public.jibens_set_order_status(uuid, text) to authenticated;
