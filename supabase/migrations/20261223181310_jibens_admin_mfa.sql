create or replace function public.jibens_has_admin_role()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jibens_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.jibens_has_admin_role() from public, anon;
grant execute on function public.jibens_has_admin_role() to authenticated;

create or replace function public.jibens_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    and (select public.jibens_has_admin_role());
$$;

revoke all on function public.jibens_is_admin() from public, anon;
grant execute on function public.jibens_is_admin() to authenticated;
