-- Aplicada via MCP: platform_admins.billing_msg + admin_billing_msg() / admin_set_billing_msg(msg).
alter table public.platform_admins add column if not exists billing_msg text not null default '' check (char_length(billing_msg) <= 600);
