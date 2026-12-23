alter table public.jibens_orders
  add column if not exists payment_claimed_at timestamptz;

alter table public.jibens_orders
  add column if not exists order_status text not null default 'New';

alter table public.jibens_orders
  drop constraint if exists jibens_orders_order_status_check;

update public.jibens_orders
  set order_status = case payment_status
    when 'Confirmed' then 'Confirmed'
    when 'Cancelled' then 'Cancelled'
    else 'New'
  end;

alter table public.jibens_orders
  add constraint jibens_orders_order_status_check
  check (order_status in ('New', 'Confirmed', 'Delivered', 'Cancelled'));

create or replace function public.jibens_claim_payment(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_payment_status text;
  v_order_status text;
  v_payment_claimed_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Sign in before reporting payment.' using errcode = '28000';
  end if;

  select payment_status, order_status, payment_claimed_at
    into v_payment_status, v_order_status, v_payment_claimed_at
    from public.jibens_orders
    where id = p_order_id and user_id = v_user_id
    for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if v_payment_status <> 'Awaiting payment' or v_order_status <> 'New' then
    raise exception 'This order is no longer awaiting payment.';
  end if;

  if v_payment_claimed_at is null then
    update public.jibens_orders
      set payment_claimed_at = now(), updated_at = now()
      where id = p_order_id;
  end if;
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
  v_payment_status text;
  v_payment_claimed_at timestamptz;
begin
  if not (select public.jibens_is_admin()) then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('Confirmed', 'Cancelled', 'Delivered') then
    raise exception 'Invalid order status.';
  end if;

  select order_status, payment_status, payment_claimed_at
    into v_current_status, v_payment_status, v_payment_claimed_at
    from public.jibens_orders
    where id = p_order_id
    for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if p_status in ('Confirmed', 'Cancelled') and v_current_status <> 'New' then
    raise exception 'Only new orders can be updated.';
  end if;
  if p_status = 'Confirmed'
     and (v_payment_status <> 'Awaiting payment' or v_payment_claimed_at is null) then
    raise exception 'The customer must report payment before it can be approved.';
  end if;
  if p_status = 'Delivered' and v_current_status <> 'Confirmed' then
    raise exception 'Only confirmed orders can be marked delivered.';
  end if;

  if p_status = 'Cancelled' then
    update public.jibens_variants v
      set stock = v.stock + oi.quantity, updated_at = now()
      from public.jibens_order_items oi
      where oi.order_id = p_order_id and oi.variant_id = v.id;
  end if;

  if p_status = 'Delivered' then
    update public.jibens_orders
      set order_status = 'Delivered', updated_at = now()
      where id = p_order_id;
  else
    update public.jibens_orders
      set order_status = p_status,
          payment_status = case
            when p_status = 'Confirmed' then 'Confirmed'
            when p_status = 'Cancelled' then 'Cancelled'
          end,
          updated_at = now()
      where id = p_order_id;
  end if;
end;
$$;

revoke all on function public.jibens_claim_payment(uuid) from public, anon;
grant execute on function public.jibens_claim_payment(uuid) to authenticated;

revoke all on function public.jibens_set_order_status(uuid, text) from public, anon;
grant execute on function public.jibens_set_order_status(uuid, text) to authenticated;
