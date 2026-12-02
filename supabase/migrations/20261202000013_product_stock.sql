-- Aplicada via MCP: products.stock (null = sem controle); create_order desconta o estoque de forma atômica
-- (erro out_of_stock quando falta); trigger orders_restock devolve ao estoque quando o pedido é recusado.
alter table public.products add column if not exists stock integer check (stock is null or (stock >= 0 and stock <= 100000));
