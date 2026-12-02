alter table public.stores add column if not exists theme jsonb not null default '{}'::jsonb;
