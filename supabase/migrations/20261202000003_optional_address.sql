-- Endereço opcional: sem endereço o pedido é salvo (lead) e o endereço é combinado pelo WhatsApp.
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
    if v_addr <> '' and (char_length(v_addr) < 5 or char_length(v_addr) > 200) then raise exception 'invalid_address'; end if;
    if v_addr <> '' and exists (select 1 from public.delivery_zones where store_id = s.id) then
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

