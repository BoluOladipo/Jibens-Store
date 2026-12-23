create or replace function public.jibens_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal1', false)
    and exists (
      select 1
      from public.jibens_admins
      where user_id = (select auth.uid())
    );
$$;

revoke all on function public.jibens_is_admin() from public, anon;
grant execute on function public.jibens_is_admin() to authenticated;
