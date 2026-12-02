-- Aplicada via MCP: payments.mp_payment_id (único), my_checkout() e mp_confirm_payment(secret, store, amount, mp_id) (idempotente, exige app_secrets name='cron').
alter table public.payments add column if not exists mp_payment_id text;
