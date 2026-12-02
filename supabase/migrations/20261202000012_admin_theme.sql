-- Aplicada via MCP: platform_admins.theme (jsonb) + admin_my_theme() / admin_set_theme(color, bg).
alter table public.platform_admins add column if not exists theme jsonb not null default '{}'::jsonb;
