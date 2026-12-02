import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { dateTime, money } from "@/lib/format";
import { adminStyle } from "@/app/admin/theme";
import { AdminNav } from "../../nav";
import { AForm } from "../../form";
import { addPayment, setBilling, setSuspended } from "../../actions";
import { renderMsg, waLink } from "../../cobranca";

export const metadata: Metadata = { title: "Loja · Administração", robots: { index: false } };
export const dynamic = "force-dynamic";

type Detail = {
  store: { id: string; slug: string; name: string; suspended: boolean; service_types: string[]; accepting_orders: boolean; whatsapp: string; created_at: string };
  owner_email: string | null;
  billing: { plan: string; price: number; paid_until: string | null } | null;
  orders: { number: number; customer_name: string; customer_phone: string; service_type: string; status: string; total: number; created_at: string }[];
  products: { name: string; price: number; active: boolean }[];
  customers: { name: string; phone: string; created_at: string }[];
};
const STATUS: Record<string, string> = { pending: "Novo", preparing: "Preparando", out: "Saiu", done: "Finalizado", rejected: "Recusado" };

export default async function Loja({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await sb.rpc("admin_store_detail", { p_store: id });
  const d = data as Detail | null;
  if (!d?.store) notFound();
  const b = d.billing;
  const { data: bm } = await sb.rpc("admin_billing_msg");
  const chargeUrl = waLink(d.store.whatsapp, renderMsg(typeof bm === "string" ? bm : "", { loja: d.store.name, valor: Number(b?.price ?? 0), vencimento: b?.paid_until ?? null }));
  const { data: pay } = await sb.rpc("admin_payments", { p_store: id });
  const payments = (pay ?? []) as { paid_at: string; amount: number; months: number; note: string; created_by: string }[];
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="lojas" />
      <p><Link href="/admin">← Todas as lojas</Link></p>
      <h1 style={{ fontFamily: "var(--font-display)", marginBottom: 4 }}>{d.store.name}</h1>
      <p className="muted"><a href={`https://${d.store.slug}.getspoor.tech`} target="_blank" rel="noopener">{d.store.slug}.getspoor.tech</a> · dono: {d.owner_email ?? "—"} · criada em {dateTime(d.store.created_at)}{d.store.suspended ? " · SUSPENSA" : ""}</p>

      <section className="card" style={{ margin: "16px 0" }}>
        <h2 style={{ marginTop: 0 }}>Plano e cobrança</h2>
        <AForm action={setBilling} submit="Salvar plano">
          <input type="hidden" name="id" value={id} />
          <div className="grid2">
            <div className="field"><label htmlFor="pl">Plano<input id="pl" name="plan" defaultValue={b?.plan ?? "basico"} /></label></div>
            <div className="field"><label htmlFor="pr">Valor mensal (R$)<input id="pr" name="price" inputMode="decimal" defaultValue={b ? String(b.price).replace(".", ",") : "0"} /></label></div>
            <div className="field"><label htmlFor="pd">Pago até<input id="pd" name="paid_until" type="date" defaultValue={b?.paid_until ?? ""} /></label></div>
          </div>
          <p className="muted">Deixe a data em branco para não ter vencimento. Passando da data, o cardápio sai do ar e não recebe pedidos.</p>
        </AForm>
        <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
          {chargeUrl && <a className="btn ghost sm" href={chargeUrl} target="_blank" rel="noopener">Cobrar no WhatsApp</a>}
          <form action={setSuspended}><input type="hidden" name="id" value={id} /><input type="hidden" name="value" value={d.store.suspended ? "0" : "1"} /><button className={`btn sm ${d.store.suspended ? "" : "danger"}`}>{d.store.suspended ? "Reativar loja" : "Suspender loja"}</button></form>
        </div>
      </section>

      <section className="card" style={{ marginBottom: 16, overflowX: "auto" }}>
        <h2 style={{ marginTop: 0 }}>Pagamentos</h2>
        <AForm action={addPayment} submit="Registrar pagamento" reset>
          <input type="hidden" name="id" value={id} />
          <div className="grid2">
            <div className="field"><label htmlFor="pa">Valor recebido (R$)<input id="pa" name="amount" inputMode="decimal" defaultValue={b && Number(b.price) > 0 ? String(b.price).replace(".", ",") : ""} required /></label></div>
            <div className="field"><label htmlFor="pm">Meses pagos<input id="pm" name="months" type="number" min={1} max={24} defaultValue={1} required /></label></div>
            <div className="field"><label htmlFor="pn">Observação (opcional)<input id="pn" name="note" maxLength={200} placeholder="Ex.: Pix, comprovante 123" /></label></div>
          </div>
          <p className="muted">O vencimento avança a partir de hoje ou da data atual de vencimento, o que for mais longe.</p>
        </AForm>
        <table className="table" style={{ marginTop: 14 }}>
          <thead><tr><th>Data</th><th>Valor</th><th>Meses</th><th>Observação</th><th>Por</th></tr></thead>
          <tbody>
            {payments.map((p, i) => <tr key={i}><td>{new Date(`${p.paid_at}T12:00:00-03:00`).toLocaleDateString("pt-BR")}</td><td>{money(Number(p.amount))}</td><td>{p.months}</td><td className="muted">{p.note || "—"}</td><td className="muted">{p.created_by || "—"}</td></tr>)}
            {!payments.length && <tr><td colSpan={5} className="muted">Nenhum pagamento registrado.</td></tr>}
          </tbody>
        </table>
      </section>

      <p className="muted">Visão somente leitura da loja, para suporte.</p>
      <section className="card" style={{ overflowX: "auto", marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Últimos pedidos</h2>
        <table className="table"><thead><tr><th>#</th><th>Cliente</th><th>Tipo</th><th>Status</th><th>Total</th><th>Quando</th></tr></thead>
          <tbody>{d.orders.map((o) => <tr key={o.number}><td>{o.number}</td><td>{o.customer_name}<div className="muted">{o.customer_phone}</div></td><td>{o.service_type === "delivery" ? "Entrega" : "Retirada"}</td><td>{STATUS[o.status] ?? o.status}</td><td>{money(Number(o.total))}</td><td>{dateTime(o.created_at)}</td></tr>)}
            {!d.orders.length && <tr><td colSpan={6} className="muted">Nenhum pedido.</td></tr>}</tbody></table>
      </section>
      <div className="grid2">
        <section className="card"><h2 style={{ marginTop: 0 }}>Produtos ({d.products.length})</h2>
          {d.products.map((p, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderTop: "1px solid var(--line)", opacity: p.active ? 1 : 0.5 }}><span>{p.name}{p.active ? "" : " (oculto)"}</span><span>{money(Number(p.price))}</span></div>)}
          {!d.products.length && <p className="muted">Nenhum produto.</p>}</section>
        <section className="card"><h2 style={{ marginTop: 0 }}>Clientes recentes</h2>
          {d.customers.map((c, i) => <div key={i} style={{ padding: "6px 0", borderTop: "1px solid var(--line)" }}>{c.name} <span className="muted">· {c.phone}</span></div>)}
          {!d.customers.length && <p className="muted">Nenhum cliente.</p>}</section>
      </div>
    </div></main>
  );
}
