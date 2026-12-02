create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  message text not null check (char_length(message) between 5 and 600),
  contact text not null default '' check (char_length(contact) <= 120),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "dono lê reports da loja" on public.reports for select to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create or replace function public.report_store(p_slug text, p_message text, p_contact text)
returns void language plpgsql security definer set search_path = public as $$
declare sid uuid; m text := btrim(coalesce(p_message, ''));
begin
  select id into sid from public.stores where slug = p_slug;
  if sid is null then raise exception 'store_not_found'; end if;
  if char_length(m) < 5 or char_length(m) > 600 then raise exception 'invalid_message'; end if;
  if (select count(*) from public.reports where store_id = sid and created_at > now() - interval '1 hour') >= 30 then raise exception 'too_many'; end if;
  insert into public.reports (store_id, message, contact) values (sid, m, left(btrim(coalesce(p_contact, '')), 120));
end $$;
revoke all on function public.report_store(text, text, text) from public;
grant execute on function public.report_store(text, text, text) to anon, authenticated;
