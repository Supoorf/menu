-- Cardápio digital multi-lojas: cada lojista tem uma loja com categorias e produtos.
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null,
  whatsapp text not null default '' check (whatsapp ~ '^[0-9]{0,15}$'),
  instagram text not null default '',
  logo_url text not null default '',
  cover_url text not null default '',
  open_text text not null default 'Aberto agora',
  info text[] not null default '{}',
  payments text[] not null default '{Pix,"Cartão na entrega",Dinheiro}',
  created_at timestamptz not null default now()
);
create index stores_owner_idx on public.stores(owner_id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  position int not null default 0
);
create index categories_store_idx on public.categories(store_id, position);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  image_url text not null default '',
  active boolean not null default true,
  position int not null default 0
);
create index products_store_idx on public.products(store_id, position);

alter table public.stores enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;

create policy stores_read on public.stores for select using (true);
create policy stores_owner_write on public.stores for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy categories_read on public.categories for select using (true);
create policy categories_owner_write on public.categories for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

create policy products_read on public.products for select using (active or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));
create policy products_owner_write on public.products for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid())));

-- Imagens: pasta = id do dono. Leitura pública, escrita só na própria pasta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy media_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
