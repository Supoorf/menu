alter table public.reports add column if not exists source text not null default 'buyer' check (source in ('buyer', 'store'));

-- O lojista reporta um problema ao administrador da plataforma.
create or replace function public.report_from_store(p_message text) returns void
language plpgsql security definer set search_path = public as $$
declare sid uuid; m text := btrim(coalesce(p_message, ''));
begin
  select id into sid from public.stores where owner_id = (select auth.uid());
  if sid is null then raise exception 'store_not_found'; end if;
  if char_length(m) < 5 or char_length(m) > 600 then raise exception 'invalid_message'; end if;
  if (select count(*) from public.reports where store_id = sid and source = 'store' and created_at > now() - interval '1 hour') >= 10 then raise exception 'too_many'; end if;
  insert into public.reports (store_id, message, contact, source) values (sid, m, '', 'store');
end $$;
revoke all on function public.report_from_store(text) from public, anon;
grant execute on function public.report_from_store(text) to authenticated;

drop function if exists public.admin_reports();
create function public.admin_reports()
returns table (id uuid, store_name text, slug text, message text, contact text, created_at timestamptz, resolved boolean, source text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select r.id, s.name, s.slug, r.message, r.contact, r.created_at, r.resolved, r.source
    from public.reports r join public.stores s on s.id = r.store_id
   order by r.resolved, r.created_at desc limit 200;
end $$;
revoke all on function public.admin_reports() from public, anon;
grant execute on function public.admin_reports() to authenticated;
