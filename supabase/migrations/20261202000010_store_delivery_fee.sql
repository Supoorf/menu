-- Taxa de entrega única por loja (stores.delivery_fee). create_order usa a taxa do bairro quando há bairros e endereço; senão, esta taxa.
-- (Aplicada via MCP: coluna + ajuste do bloco de taxa em create_order.)
alter table public.stores add column if not exists delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0 and delivery_fee <= 1000);
