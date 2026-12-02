import Link from "next/link";
import { requireStore } from "@/lib/store";
import { money } from "@/lib/format";

export default async function Relatorios({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const { sb, store } = await requireStore();
  const dias = [7, 30, 90].includes(Number((await searchParams).dias)) ? Number((await searchParams).dias) : 7;
  const since = new Date(Date.now() - dias * 86400_000).toISOString();
  const { data } = await sb.from("orders").select("total, service_type, created_at, status, paid").eq("store_id", store.id).gte("created_at", since).limit(10000);
  const orders = ((data ?? []) as { total: number; service_type: string; created_at: string; status: string; paid: boolean }[]).filter((o) => o.status !== "rejected");
  const sales = orders.reduce((s, o) => s + Number(o.total), 0);
  const avg = orders.length ? sales / orders.length : 0;
  const by = (k: "delivery" | "pickup") => { const l = orders.filter((o) => o.service_type === k); return { n: l.length, total: l.reduce((s, o) => s + Number(o.total), 0) }; };
  const day = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));
  const perDay = new Map<string, number>();
  for (let i = Math.min(dias, 14) - 1; i >= 0; i--) perDay.set(day(new Date(Date.now() - i * 86400_000).toISOString()), 0);
  for (const o of orders) { const d = day(o.created_at); if (perDay.has(d)) perDay.set(d, (perDay.get(d) ?? 0) + Number(o.total)); }
  const max = Math.max(1, ...perDay.values());
  const svc = [["Entrega", by("delivery")], ["Retirada", by("pickup")]] as const;
  return (
    <div className="page">
      <h1>Relatórios</h1>
      <div className="tabs-row">{[7, 30, 90].map((d) => <Link key={d} className="chip" href={`/painel/relatorios?dias=${d}`} aria-current={d === dias}>Últimos {d} dias</Link>)}</div>
      <div className="kpis">
        <div className="kpi"><small>Quantidade de pedidos</small><strong>{orders.length}</strong></div>
        <div className="kpi"><small>Vendas totais</small><strong>{money(sales)}</strong></div>
        <div className="kpi"><small>Ticket médio</small><strong>{money(avg)}</strong></div>
        <div className="kpi"><small>Ainda não pagos</small><strong>{orders.filter((o) => !o.paid).length}</strong></div>
      </div>
      <section className="card">
        <h2>Vendas por dia{dias > 14 ? " (últimos 14)" : ""}</h2>
        <div className="bars">
          {[...perDay].map(([d, v]) => (
            <div className="bar-row" key={d}><span className="muted">{d.slice(8)}/{d.slice(5, 7)}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${(v / max) * 100}%` }} /></div><span>{money(v)}</span></div>
          ))}
        </div>
      </section>
      <section className="card scroll-x">
        <h2>Tipo de serviço</h2>
        <table className="table"><thead><tr><th>Tipo</th><th>Pedidos</th><th>Vendas</th><th>Ticket médio</th></tr></thead>
          <tbody>{svc.map(([n, v]) => <tr key={n}><td>{n}</td><td>{v.n}</td><td>{money(v.total)}</td><td>{money(v.n ? v.total / v.n : 0)}</td></tr>)}</tbody></table>
      </section>
    </div>
  );
}
