-- Opções de produto, pedidos, clientes, cupons, zonas de entrega e horários.

alter table public.stores
  add column service_types text[] not null default '{delivery,pickup}',
  add column hours jsonb not null default '{}'::jsonb,
  add column min_order numeric(10,2) not null default 0 check (min_order >= 0),
  add column accepting_orders boolean not null default true,
  add column order_seq int not null default 0;

create table public.option_groups (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  min_select int not null default 0 check (min_select >= 0),
  max_select int not null default 1 check (max_select >= 1),
  position int not null default 0,
  check (min_select <= max_select)
);
create index option_groups_store_idx on public.option_groups(store_id);

create table public.options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.option_groups(id) on delete cascade,
  name text not null,
  price_delta numeric(10,2) not null default 0 check (price_delta >= 0),
  active boolean not null default true,
  position int not null default 0
);
create index options_group_idx on public.options(group_id);

create table public.product_option_groups (
  product_id uuid not null references public.products(id) on delete cascade,
  group_id uuid not null references public.option_groups(id) on delete cascade,
  primary key (product_id, group_id)
);
create index pog_group_idx on public.product_option_groups(group_id);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  fee numeric(10,2) not null default 0 check (fee >= 0),
  position int not null default 0
);
create index delivery_zones_store_idx on public.delivery_zones(store_id);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  code text not null check (code = upper(code)),
  kind text not null check (kind in ('percent','fixed')),
  value numeric(10,2) not null check (value > 0),
  min_order numeric(10,2) not null default 0,
  max_uses int,
  used int not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  unique (store_id, code)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  phone text not null,
  created_at timestamptz not null default now(),
  unique (store_id, phone)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  number int not null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  service_type text not null check (service_type in ('delivery','pickup')),
  address text not null default '',
  zone_name text not null default '',
  payment_method text not null default '',
  change_for numeric(10,2),
  notes text not null default '',
  subtotal numeric(10,2) not null,
  delivery_fee numeric(10,2) not null default 0,
  discount numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  coupon_code text not null default '',
  status text not null default 'pending' check (status in ('pending','preparing','out','done','rejected')),
  paid boolean not null default false,
  created_at timestamptz not null default now(),
  unique (store_id, number)
);
create index orders_store_idx on public.orders(store_id, created_at desc);
create index orders_customer_idx on public.orders(customer_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  unit_price numeric(10,2) not null,
  qty int not null check (qty between 1 and 99),
  options jsonb not null default '[]'::jsonb,
  notes text not null default ''
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);

alter table public.option_groups enable row level security;
alter table public.options enable row level security;
alter table public.product_option_groups enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.coupons enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy og_read on public.option_groups for select using (true);
create policy og_owner on public.option_groups for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy options_read on public.options for select using (true);
create policy options_owner on public.options for all to authenticated
  using (exists (select 1 from public.option_groups g join public.stores s on s.id = g.store_id where g.id = group_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.option_groups g join public.stores s on s.id = g.store_id where g.id = group_id and s.owner_id = (select auth.uid())));

create policy pog_read on public.product_option_groups for select using (true);
create policy pog_owner on public.product_option_groups for all to authenticated
  using (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = product_id and s.owner_id = (select auth.uid())));

create policy zones_read on public.delivery_zones for select using (true);
create policy zones_owner on public.delivery_zones for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy coupons_owner on public.coupons for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy customers_owner on public.customers for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy orders_owner on public.orders for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy order_items_owner on public.order_items for all to authenticated
  using (exists (select 1 from public.orders o join public.stores s on s.id = o.store_id where o.id = order_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.orders o join public.stores s on s.id = o.store_id where o.id = order_id and s.owner_id = (select auth.uid())));

-- Prévia de cupom (o cliente vê o desconto antes de enviar).
create or replace function public.quote_coupon(p_slug text, p_code text, p_subtotal numeric)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c public.coupons%rowtype; v_disc numeric;
begin
  select cp.* into c from public.coupons cp join public.stores s on s.id = cp.store_id
   where s.slug = p_slug and cp.code = upper(btrim(p_code)) and cp.active
     and (cp.starts_at is null or cp.starts_at <= now()) and (cp.ends_at is null or cp.ends_at >= now())
     and (cp.max_uses is null or cp.used < cp.max_uses);
  if not found then return jsonb_build_object('valid', false, 'reason', 'Cupom inválido ou expirado.'); end if;
  if p_subtotal < c.min_order then
    return jsonb_build_object('valid', false, 'reason', 'Pedido mínimo do cupom: R$ ' || to_char(c.min_order, 'FM999990D00'));
  end if;
  v_disc := least(p_subtotal, case when c.kind = 'percent' then round(p_subtotal * c.value / 100, 2) else c.value end);
  return jsonb_build_object('valid', true, 'discount', v_disc);
end $$;

-- Cria o pedido: preços, opções, cupom e taxa são recalculados AQUI, nunca confiados ao navegador.
create or replace function public.create_order(p_slug text, p_order jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.stores%rowtype;
  v_type text := p_order->>'service_type';
  v_name text := btrim(coalesce(p_order->>'customer_name', ''));
  v_phone text := regexp_replace(coalesce(p_order->>'customer_phone', ''), '\D', '', 'g');
  v_addr text := btrim(coalesce(p_order->>'address', ''));
  v_zone public.delivery_zones%rowtype;
  v_item jsonb; v_prod public.products%rowtype; v_qty int;
  v_opt_ids uuid[]; v_opts jsonb; v_extra numeric; v_unit numeric;
  v_subtotal numeric := 0; v_items jsonb := '[]'::jsonb;
  g record; v_cnt int;
  v_fee numeric := 0; v_disc numeric := 0; v_total numeric;
  v_code text := upper(btrim(coalesce(p_order->>'coupon_code', '')));
  c public.coupons%rowtype;
  v_num int; v_cust uuid; v_order uuid; v_change numeric;
begin
  select * into s from public.stores where slug = p_slug;
  if not found then raise exception 'store_not_found'; end if;
  if not s.accepting_orders then raise exception 'store_closed'; end if;
  if v_type is null or not (v_type = any (s.service_types)) then raise exception 'invalid_service_type'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then raise exception 'invalid_name'; end if;
  if char_length(v_phone) < 10 or char_length(v_phone) > 13 then raise exception 'invalid_phone'; end if;
  if jsonb_typeof(p_order->'items') is distinct from 'array' or jsonb_array_length(p_order->'items') = 0 or jsonb_array_length(p_order->'items') > 60 then
    raise exception 'empty_cart';
  end if;

  for v_item in select * from jsonb_array_elements(p_order->'items') loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'invalid_qty'; end if;
    select * into v_prod from public.products where id = (v_item->>'product_id')::uuid and store_id = s.id and active;
    if not found then raise exception 'invalid_product'; end if;

    select coalesce(array_agg(x::uuid), '{}') into v_opt_ids from jsonb_array_elements_text(coalesce(v_item->'options', '[]'::jsonb)) x;
    if exists (select 1 from unnest(v_opt_ids) oid where not exists (
        select 1 from public.options op join public.product_option_groups pg on pg.group_id = op.group_id
         where op.id = oid and op.active and pg.product_id = v_prod.id)) then
      raise exception 'invalid_option';
    end if;
    for g in select og.id, og.name, og.min_select, og.max_select
               from public.option_groups og join public.product_option_groups pg on pg.group_id = og.id
              where pg.product_id = v_prod.id loop
      select count(*) into v_cnt from public.options op where op.group_id = g.id and op.id = any (v_opt_ids);
      if v_cnt < g.min_select or v_cnt > g.max_select then raise exception 'invalid_option_count:%', g.name; end if;
    end loop;

    select coalesce(jsonb_agg(jsonb_build_object('group', og.name, 'name', op.name, 'price', op.price_delta) order by og.position, op.position), '[]'::jsonb),
           coalesce(sum(op.price_delta), 0)
      into v_opts, v_extra
      from public.options op join public.option_groups og on og.id = op.group_id
     where op.id = any (v_opt_ids);
    v_unit := v_prod.price + v_extra;
    v_subtotal := v_subtotal + v_unit * v_qty;
    v_items := v_items || jsonb_build_object('product_id', v_prod.id, 'name', v_prod.name, 'unit_price', v_unit,
                                              'qty', v_qty, 'options', v_opts, 'notes', left(btrim(coalesce(v_item->>'notes', '')), 200));
  end loop;

  if v_subtotal < s.min_order then raise exception 'below_min_order'; end if;

  if v_type = 'delivery' then
    if char_length(v_addr) < 5 or char_length(v_addr) > 200 then raise exception 'invalid_address'; end if;
    if exists (select 1 from public.delivery_zones where store_id = s.id) then
      select * into v_zone from public.delivery_zones where id = nullif(p_order->>'zone_id', '')::uuid and store_id = s.id;
      if not found then raise exception 'invalid_zone'; end if;
      v_fee := v_zone.fee;
    end if;
  end if;

  if v_code <> '' then
    select * into c from public.coupons
     where store_id = s.id and code = v_code and active
       and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now())
       and (max_uses is null or used < max_uses)
     for update;
    if not found or v_subtotal < c.min_order then raise exception 'invalid_coupon'; end if;
    v_disc := least(v_subtotal, case when c.kind = 'percent' then round(v_subtotal * c.value / 100, 2) else c.value end);
    update public.coupons set used = used + 1 where id = c.id;
  end if;

  v_total := v_subtotal + v_fee - v_disc;
  update public.stores set order_seq = order_seq + 1 where id = s.id returning order_seq into v_num;

  insert into public.customers (store_id, name, phone) values (s.id, v_name, v_phone)
  on conflict (store_id, phone) do update set name = excluded.name returning id into v_cust;

  v_change := nullif(p_order->>'change_for', '')::numeric;
  insert into public.orders (store_id, number, customer_id, customer_name, customer_phone, service_type, address, zone_name,
                             payment_method, change_for, notes, subtotal, delivery_fee, discount, total, coupon_code)
  values (s.id, v_num, v_cust, v_name, v_phone, v_type, case when v_type = 'delivery' then v_addr else '' end, coalesce(v_zone.name, ''),
          left(btrim(coalesce(p_order->>'payment_method', '')), 60), v_change, left(btrim(coalesce(p_order->>'notes', '')), 300),
          v_subtotal, v_fee, v_disc, v_total, v_code)
  returning id into v_order;

  insert into public.order_items (order_id, product_id, name, unit_price, qty, options, notes)
  select v_order, (i->>'product_id')::uuid, i->>'name', (i->>'unit_price')::numeric, (i->>'qty')::int, i->'options', i->>'notes'
    from jsonb_array_elements(v_items) i;

  return jsonb_build_object('id', v_order, 'number', v_num, 'subtotal', v_subtotal, 'delivery_fee', v_fee, 'discount', v_disc, 'total', v_total);
end $$;

revoke all on function public.create_order(text, jsonb) from public;
revoke all on function public.quote_coupon(text, text, numeric) from public;
grant execute on function public.create_order(text, jsonb) to anon, authenticated;
grant execute on function public.quote_coupon(text, text, numeric) to anon, authenticated;
