import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { dateTime, money } from "@/lib/format";
import { sair } from "../entrar/actions";
import { AdminNav } from "./nav";
import { AForm } from "./form";
import { deleteInvite, inviteStore, resolveReport, setSuspended } from "./actions";

export const metadata: Metadata = { title: "Administração", robots: { index: false } };
export const dynamic = "force-dynamic";

type Row = { id: string; slug: string; name: string; owner_email: string | null; created_at: string; suspended: boolean; orders: number; revenue: number; orders_7d: number; orders_30d: number; customers: number; open_reports: number; plan: string | null; price: number | null; paid_until: string | null };
type Inv = { email: string; slug: string; name: string; created_at: string };
type Rep = { id: string; store_name: string; slug: string; message: string; contact: string; created_at: string; resolved: boolean; source: "buyer" | "store" };

export default async function Admin() {
  const sb = await supabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const [o, r, iv] = await Promise.all([sb.rpc("admin_overview"), sb.rpc("admin_reports"), sb.rpc("admin_invites")]);
  const invites = (iv.data ?? []) as Inv[];
  const stores = (o.data ?? []) as Row[];
  const reports = (r.data ?? []) as Rep[];
  const sum = (k: keyof Row) => stores.reduce((s, x) => s + Number(x[k]), 0);
  const open = reports.filter((x) => !x.resolved);
  return (
    <main className="app-theme app-light admin-page"><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="lojas" />
      <div className="kpis">
        <div className="kpi"><small>Lojas</small><strong>{stores.length}</strong></div>
        <div className="kpi"><small>Pedidos (30 dias)</small><strong>{sum("orders_30d")}</strong></div>
        <div className="kpi"><small>Pedidos (7 dias)</small><strong>{sum("orders_7d")}</strong></div>
        <div className="kpi"><small>Clientes</small><strong>{sum("customers")}</strong></div>
        <div className="kpi"><small>Avisos abertos</small><strong>{open.length}</strong></div>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Novo cliente</h2>
        <p className="muted">Reserve a loja do cliente. Quando ele criar a conta com este e-mail e confirmar, a loja já aparece pronta no painel dele.</p>
        <AForm action={inviteStore} submit="Criar convite" reset>
          <div className="grid2">
            <div className="field"><label htmlFor="ie">E-mail do cliente<input id="ie" name="email" type="email" required /></label></div>
            <div className="field"><label htmlFor="in">Nome da loja<input id="in" name="name" required /></label></div>
            <div className="field"><label htmlFor="is">Endereço (nome.getspoor.tech)<input id="is" name="slug" placeholder="minha-loja" required /></label></div>
          </div>
        </AForm>
        {invites.length > 0 && (
          <table className="table" style={{ marginTop: 14 }}>
            <thead><tr><th>E-mail</th><th>Loja</th><th>Endereço</th><th /></tr></thead>
            <tbody>{invites.map((i) => (
              <tr key={i.email}><td>{i.email}</td><td>{i.name}</td><td>{i.slug}</td>
                <td><form action={deleteInvite}><input type="hidden" name="email" value={i.email} /><button className="btn ghost sm">Cancelar</button></form></td></tr>
            ))}</tbody>
          </table>
        )}
      </section>

      <section className="card" style={{ overflowX: "auto", marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Lojas</h2>
        <table className="table">
          <thead><tr><th>Loja</th><th>Dono</th><th>Plano</th><th>Vence</th><th>Pedidos</th><th>30 d</th><th>Avisos</th><th /></tr></thead>
          <tbody>
            {stores.map((s) => (
              <tr key={s.id}>
                <td><a href={`https://${s.slug}.getspoor.tech`} target="_blank" rel="noopener"><b>{s.name}</b></a><div className="muted">{s.slug}.getspoor.tech{s.suspended ? " · suspensa" : ""}</div></td>
                <td>{s.owner_email ?? "—"}</td>
                <td>{s.plan ?? "—"}{Number(s.price) > 0 ? ` · ${money(Number(s.price))}` : ""}</td>
                <td>{s.paid_until ? new Date(`${s.paid_until}T12:00:00-03:00`).toLocaleDateString("pt-BR") : "sem prazo"}{s.paid_until && s.paid_until < new Date().toISOString().slice(0, 10) ? " · vencido" : ""}</td>
                <td>{s.orders}</td><td>{s.orders_30d}</td><td>{s.open_reports}</td>
                <td style={{ whiteSpace: "nowrap" }}><a className="btn ghost sm" href={`/admin/lojas/${s.id}`}>Gerenciar</a> <form action={setSuspended} style={{ display: "inline" }}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="value" value={s.suspended ? "0" : "1"} /><button className={`btn sm ${s.suspended ? "" : "danger"}`}>{s.suspended ? "Reativar" : "Suspender"}</button></form></td>
              </tr>
            ))}
            {!stores.length && <tr><td colSpan={8} className="muted">Nenhuma loja ainda.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Avisos reportados</h2>
        {reports.map((x) => (
          <div key={x.id} style={{ display: "flex", gap: 12, justifyContent: "space-between", padding: "12px 0", borderTop: "1px solid var(--line)", opacity: x.resolved ? 0.55 : 1 }}>
            <div style={{ minWidth: 0 }}>
              <div><b>{x.store_name}</b> <span className="muted">· {x.source === "store" ? "da loja" : "de comprador"} · {dateTime(x.created_at)}{x.contact ? ` · ${x.contact}` : ""}</span></div>
              <p style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}>{x.message}</p>
            </div>
            <form action={resolveReport}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="value" value={x.resolved ? "0" : "1"} /><button className="btn ghost sm">{x.resolved ? "Reabrir" : "Resolvido"}</button></form>
          </div>
        ))}
        {!reports.length && <p className="muted">Nenhum aviso.</p>}
      </section>
    </div></main>
  );
}
