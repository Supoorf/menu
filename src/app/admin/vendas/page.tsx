import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { dateTime, money } from "@/lib/format";
import { adminStyle } from "../theme";
import { AdminNav } from "../nav";

export const metadata: Metadata = { title: "Vendas · Administração", robots: { index: false } };
export const dynamic = "force-dynamic";

type Sales = {
  days: number; rejected: number;
  totals: { orders: number; revenue: number; avg: number };
  by_day: { day: string; orders: number; revenue: number }[];
  by_store: { id: string; name: string; slug: string; orders: number; revenue: number; avg: number }[];
  top_products: { name: string; store_name: string; qty: number; revenue: number }[];
  recent: { store_name: string; number: number; customer_name: string; service_type: string; status: string; total: number; created_at: string }[];
  idle: { id: string; name: string; slug: string; last_order: string | null }[];
};
const STATUS: Record<string, string> = { pending: "Novo", preparing: "Preparando", out: "Saiu", done: "Finalizado", rejected: "Recusado" };

export default async function Vendas({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const sp = await searchParams;
  const dias = [7, 30, 90].includes(Number(sp.dias)) ? Number(sp.dias) : 30;
  const sb = await supabase();
  const { data: me } = await sb.auth.getUser();
  if (!me.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const { data } = await sb.rpc("admin_sales", { p_days: dias });
  const d = data as Sales | null;
  if (!d) notFound();
  const max = Math.max(1, ...d.by_day.map((x) => Number(x.revenue)));
  const maxStore = Math.max(1, ...d.by_store.map((x) => Number(x.revenue)));
  const fmtDay = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="vendas" />
      <div className="tabs-row" style={{ alignItems: "center" }}>
        {[7, 30, 90].map((n) => <Link key={n} className="chip" href={`/admin/vendas?dias=${n}`} aria-current={n === dias}>Últimos {n} dias</Link>)}
        <a className="btn ghost sm" href={`/admin/vendas/export?dias=${dias}`} style={{ marginLeft: "auto" }}>Baixar planilha (CSV)</a>
      </div>
      <div className="kpis">
        <div className="kpi"><small>Pedidos</small><strong>{d.totals.orders}</strong></div>
        <div className="kpi"><small>Vendas das lojas</small><strong>{money(Number(d.totals.revenue))}</strong></div>
        <div className="kpi"><small>Ticket médio</small><strong>{money(Number(d.totals.avg))}</strong></div>
        <div className="kpi"><small>Pedidos recusados</small><strong>{d.rejected}</strong></div>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Vendas por dia</h2>
        <div className="bars">
          {d.by_day.map((x) => (
            <div className="bar-row" key={x.day}><span className="muted">{fmtDay(x.day)}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${(Number(x.revenue) / max) * 100}%` }} /></div><span>{money(Number(x.revenue))}</span></div>
          ))}
        </div>
      </section>

      <section className="card" style={{ overflowX: "auto", marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Vendas por loja</h2>
        <table className="table">
          <thead><tr><th>Loja</th><th>Pedidos</th><th>Vendas</th><th>Ticket médio</th><th style={{ width: "28%" }} /></tr></thead>
          <tbody>
            {d.by_store.map((s) => (
              <tr key={s.id}><td><Link href={`/admin/lojas/${s.id}`}><b>{s.name}</b></Link><div className="muted">{s.slug}.getspoor.tech</div></td><td>{s.orders}</td><td>{money(Number(s.revenue))}</td><td>{money(Number(s.avg))}</td>
                <td><div className="bar-track"><div className="bar-fill" style={{ width: `${(Number(s.revenue) / maxStore) * 100}%` }} /></div></td></tr>
            ))}
            {!d.by_store.length && <tr><td colSpan={5} className="muted">Nenhuma loja ainda.</td></tr>}
          </tbody>
        </table>
      </section>

      <div className="grid2" style={{ marginBottom: 16 }}>
        <section className="card" style={{ overflowX: "auto" }}>
          <h2 style={{ marginTop: 0 }}>Produtos mais vendidos</h2>
          <table className="table">
            <thead><tr><th>Produto</th><th>Loja</th><th>Qtd.</th><th>Total</th></tr></thead>
            <tbody>
              {d.top_products.map((p, i) => <tr key={i}><td><b>{p.name}</b></td><td className="muted">{p.store_name}</td><td>{p.qty}</td><td>{money(Number(p.revenue))}</td></tr>)}
              {!d.top_products.length && <tr><td colSpan={4} className="muted">Nenhuma venda no período.</td></tr>}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Lojas paradas</h2>
          <p className="muted">Ativas, sem nenhum pedido nos últimos 14 dias. Vale entrar em contato.</p>
          {d.idle.map((s) => (
            <div key={s.id} className="bill-row"><span><b>{s.name}</b> <span className="muted">· {s.last_order ? `último pedido em ${dateTime(s.last_order)}` : "nunca recebeu pedido"}</span></span><Link className="btn ghost sm" href={`/admin/lojas/${s.id}`}>Ver loja</Link></div>
          ))}
          {!d.idle.length && <p className="muted">Todas as lojas ativas tiveram pedidos nos últimos 14 dias.</p>}
        </section>
      </div>

      <section className="card" style={{ overflowX: "auto" }}>
        <h2 style={{ marginTop: 0 }}>Pedidos recentes</h2>
        <table className="table">
          <thead><tr><th>Loja</th><th>#</th><th>Cliente</th><th>Tipo</th><th>Status</th><th>Total</th><th>Quando</th></tr></thead>
          <tbody>
            {d.recent.map((o, i) => <tr key={i}><td>{o.store_name}</td><td>{o.number}</td><td>{o.customer_name}</td><td>{o.service_type === "delivery" ? "Entrega" : "Retirada"}</td><td>{STATUS[o.status] ?? o.status}</td><td>{money(Number(o.total))}</td><td style={{ whiteSpace: "nowrap" }}>{dateTime(o.created_at)}</td></tr>)}
            {!d.recent.length && <tr><td colSpan={7} className="muted">Nenhum pedido ainda.</td></tr>}
          </tbody>
        </table>
      </section>
    </div></main>
  );
}
