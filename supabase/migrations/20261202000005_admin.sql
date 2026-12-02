-- Painel do administrador da plataforma.
alter table public.stores add column if not exists suspended boolean not null default false;
alter table public.reports add column if not exists resolved boolean not null default false;

create table if not exists public.platform_admins (email text primary key check (email = lower(email)));
alter table public.platform_admins enable row level security; -- sem policies: ninguém lê direto
insert into public.platform_admins (email) values ('suportespoorbrasil@gmail.com') on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.platform_admins a join auth.users u on lower(u.email) = a.email
                  where u.id = (select auth.uid()) and u.email_confirmed_at is not null);
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.admin_overview()
returns table (id uuid, slug text, name text, owner_email text, created_at timestamptz, suspended boolean,
               orders bigint, revenue numeric, orders_7d bigint, orders_30d bigint, customers bigint, open_reports bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
  select s.id, s.slug, s.name, u.email::text, s.created_at, s.suspended,
    (select count(*) from public.orders o where o.store_id = s.id),
    (select coalesce(sum(o.total), 0) from public.orders o where o.store_id = s.id and o.status <> 'rejected'),
    (select count(*) from public.orders o where o.store_id = s.id and o.created_at > now() - interval '7 days'),
    (select count(*) from public.orders o where o.store_id = s.id and o.created_at > now() - interval '30 days'),
    (select count(*) from public.customers c where c.store_id = s.id),
    (select count(*) from public.reports r where r.store_id = s.id and not r.resolved)
  from public.stores s left join auth.users u on u.id = s.owner_id
  order by s.created_at desc;
end $$;

create or replace function public.admin_reports()
returns table (id uuid, store_name text, slug text, message text, contact text, created_at timestamptz, resolved boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select r.id, s.name, s.slug, r.message, r.contact, r.created_at, r.resolved
    from public.reports r join public.stores s on s.id = r.store_id
   order by r.resolved, r.created_at desc limit 200;
end $$;

create or replace function public.admin_set_suspended(p_store uuid, p_value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.stores set suspended = p_value where id = p_store;
end $$;

create or replace function public.admin_resolve_report(p_id uuid, p_value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.reports set resolved = p_value where id = p_id;
end $$;

revoke all on function public.admin_overview(), public.admin_reports(), public.admin_set_suspended(uuid, boolean), public.admin_resolve_report(uuid, boolean) from public, anon;
grant execute on function public.admin_overview(), public.admin_reports(), public.admin_set_suspended(uuid, boolean), public.admin_resolve_report(uuid, boolean) to authenticated;

-- Loja suspensa não recebe pedidos, nem por chamada direta.
create or replace function public.block_suspended_orders() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.stores where id = new.store_id and suspended) then raise exception 'store_closed'; end if;
  return new;
end $$;
drop trigger if exists orders_block_suspended on public.orders;
create trigger orders_block_suspended before insert on public.orders for each row execute function public.block_suspended_orders();
revoke execute on function public.block_suspended_orders() from public, anon, authenticated;
