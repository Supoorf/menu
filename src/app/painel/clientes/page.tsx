import { requireStore } from "@/lib/store";
import { dateTime, money, phoneFmt } from "@/lib/format";

type Row = { id: string; name: string; phone: string; created_at: string };

export default async function Clientes() {
  const { sb, store } = await requireStore();
  const [cs, os] = await Promise.all([
    sb.from("customers").select("id, name, phone, created_at").eq("store_id", store.id).order("created_at", { ascending: false }).limit(1000),
    sb.from("orders").select("customer_id, total, created_at, status").eq("store_id", store.id).neq("status", "rejected").limit(5000),
  ]);
  const stats = new Map<string, { n: number; total: number; last: string }>();
  for (const o of (os.data ?? []) as { customer_id: string | null; total: number; created_at: string }[]) {
    if (!o.customer_id) continue;
    const s = stats.get(o.customer_id) ?? { n: 0, total: 0, last: "" };
    s.n += 1; s.total += Number(o.total); if (o.created_at > s.last) s.last = o.created_at;
    stats.set(o.customer_id, s);
  }
  const rows = ((cs.data ?? []) as Row[]).map((c) => ({ ...c, ...(stats.get(c.id) ?? { n: 0, total: 0, last: "" }) }));
  const seg = (n: number) => (n >= 10 ? "Comprador elite" : n >= 3 ? "Comprador frequente" : n >= 1 ? "Comprador" : "Nunca comprou");
  return (
    <div className="page">
      <h1>Clientes</h1>
      <p className="muted">Total de clientes: {rows.length}. Eles entram aqui sozinhos no primeiro pedido.</p>
      <section className="card scroll-x">
        <table className="table">
          <thead><tr><th>Cliente</th><th>Segmento</th><th>Pedidos</th><th>Total gasto</th><th>Último pedido</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><div className="muted">{phoneFmt(c.phone)}</div></td>
                <td>{seg(c.n)}</td><td>{c.n}</td><td>{money(c.total)}</td><td>{c.last ? dateTime(c.last) : "—"}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="muted">Nenhum cliente ainda.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
