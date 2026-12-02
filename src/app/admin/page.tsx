import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { dateTime, money } from "@/lib/format";
import { sair } from "../entrar/actions";
import { adminStyle } from "@/app/admin/theme";
import { AdminNav } from "./nav";
import { AForm } from "./form";
import { deleteInvite, inviteStore, resolveReport, saveBillingMsg, setNotice, setSuspended } from "./actions";
import { renderMsg, waLink } from "./cobranca";

export const metadata: Metadata = { title: "Administração", robots: { index: false } };
export const dynamic = "force-dynamic";

type Row = { id: string; slug: string; name: string; owner_email: string | null; created_at: string; suspended: boolean; orders: number; revenue: number; orders_7d: number; orders_30d: number; customers: number; open_reports: number; plan: string | null; price: number | null; paid_until: string | null };
type Inv = { email: string; slug: string; name: string; created_at: string };
type Rep = { id: string; store_name: string; slug: string; message: string; contact: string; created_at: string; resolved: boolean; source: "buyer" | "store" };

export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const sp = await searchParams;
  const sb = await supabase();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const [o, r, iv, rec, nt, ct, bm] = await Promise.all([sb.rpc("admin_overview"), sb.rpc("admin_reports"), sb.rpc("admin_invites"), sb.rpc("admin_month_received"), sb.rpc("admin_notice"), sb.rpc("admin_billing_contacts"), sb.rpc("admin_billing_msg")]);
  const billingMsg = typeof bm.data === "string" ? bm.data : "";
  const contacts = new Map(((ct.data ?? []) as { store_id: string; whatsapp: string }[]).map((c) => [c.store_id, c.whatsapp]));
  const notice = ((nt.data ?? []) as { message: string; active: boolean }[])[0] ?? { message: "", active: false };
  const invites = (iv.data ?? []) as Inv[];
  const stores = (o.data ?? []) as Row[];
  const reports = (r.data ?? []) as Rep[];
  const sum = (k: keyof Row) => stores.reduce((s, x) => s + Number(x[k]), 0);
  const open = reports.filter((x) => !x.resolved);
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const in7 = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() + 7 * 86400_000));
  const overdue = stores.filter((x) => x.paid_until && x.paid_until < today);
  const soon = stores.filter((x) => x.paid_until && x.paid_until >= today && x.paid_until <= in7);
  const expected = stores.filter((x) => !x.suspended).reduce((t, x) => t + Number(x.price ?? 0), 0);
  const q = (sp.q ?? "").trim().toLowerCase();
  const f = sp.f ?? "todas";
  const shown = stores.filter((x) => {
    if (q && !`${x.name} ${x.slug} ${x.owner_email ?? ""}`.toLowerCase().includes(q)) return false;
    if (f === "vencidas") return overdue.includes(x);
    if (f === "vencem") return soon.includes(x);
    if (f === "suspensas") return x.suspended;
    return true;
  });
  const wa = (x: Row) => waLink(contacts.get(x.id), renderMsg(billingMsg, { loja: x.name, valor: Number(x.price ?? 0), vencimento: x.paid_until }));
  const fmtDate = (d: string) => new Date(`${d}T12:00:00-03:00`).toLocaleDateString("pt-BR");
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="lojas" />
      <div className="kpis">
        <div className="kpi"><small>Lojas</small><strong>{stores.length}</strong></div>
        <div className="kpi"><small>Pedidos (30 dias)</small><strong>{sum("orders_30d")}</strong></div>
        <div className="kpi"><small>Pedidos (7 dias)</small><strong>{sum("orders_7d")}</strong></div>
        <div className="kpi"><small>Clientes</small><strong>{sum("customers")}</strong></div>
        <div className="kpi"><small>Avisos abertos</small><strong>{open.length}</strong></div>
        <div className="kpi"><small>Previsto por mês</small><strong>{money(expected)}</strong></div>
        <div className="kpi"><small>Recebido no mês</small><strong>{money(Number(rec.data ?? 0))}</strong></div>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Cobrança</h2>
        {overdue.length + soon.length === 0 && <p className="muted">Nenhuma loja vencida ou vencendo nos próximos 7 dias.</p>}
        {overdue.map((x) => <div key={x.id} className="bill-row"><span><span className="badge rejected">Vencida</span> <b>{x.name}</b> <span className="muted">· venceu em {fmtDate(x.paid_until!)} · {x.owner_email ?? "—"}</span></span><span style={{ display: "flex", gap: 6 }}>{wa(x) && <a className="btn ghost sm" href={wa(x)!} target="_blank" rel="noopener">Cobrar no WhatsApp</a>}<a className="btn ghost sm" href={`/admin/lojas/${x.id}`}>Registrar pagamento</a></span></div>)}
        {soon.map((x) => <div key={x.id} className="bill-row"><span><span className="badge pending">Vence em breve</span> <b>{x.name}</b> <span className="muted">· vence em {fmtDate(x.paid_until!)} · {x.owner_email ?? "—"}</span></span><span style={{ display: "flex", gap: 6 }}>{wa(x) && <a className="btn ghost sm" href={wa(x)!} target="_blank" rel="noopener">Avisar no WhatsApp</a>}<a className="btn ghost sm" href={`/admin/lojas/${x.id}`}>Registrar pagamento</a></span></div>)}
        <details className="adv" style={{ marginTop: 14 }}><summary>Mensagem de cobrança (WhatsApp)</summary>
          <p className="muted">Use {"{loja}"}, {"{valor}"} e {"{vencimento}"}. Coloque aqui também sua chave Pix ou os dados para pagamento. Vazio usa a mensagem padrão.</p>
          <AForm action={saveBillingMsg} submit="Salvar mensagem">
            <div className="field"><label htmlFor="bmsg">Texto<textarea id="bmsg" name="msg" rows={4} maxLength={600} defaultValue={billingMsg} placeholder="Olá! O plano da loja {loja} ({valor}) vence em {vencimento}. Pix: ..." /></label></div>
          </AForm>
        </details>
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Comunicado para lojistas</h2>
        <p className="muted">Aparece no topo do painel de todas as lojas enquanto estiver ligado. Use para avisar de manutenção ou novidades.</p>
        <AForm action={setNotice} submit="Salvar comunicado">
          <div className="field"><label htmlFor="nm">Mensagem (até 300 letras)<textarea id="nm" name="message" rows={2} maxLength={300} defaultValue={notice.message} /></label></div>
          <label className="check"><input type="checkbox" name="active" defaultChecked={notice.active} /> Mostrar para os lojistas agora</label>
        </AForm>
      </section>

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
        <h2 style={{ marginTop: 0 }}>Lojas ({shown.length})</h2>
        <form method="get" className="admin-filter">
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Buscar por nome, endereço ou e-mail" aria-label="Buscar loja" />
          <select name="f" defaultValue={f} aria-label="Filtro"><option value="todas">Todas</option><option value="vencidas">Vencidas</option><option value="vencem">Vencem em 7 dias</option><option value="suspensas">Suspensas</option></select>
          <button className="btn ghost sm">Filtrar</button>
        </form>
        <table className="table">
          <thead><tr><th>Loja</th><th>Dono</th><th>Plano</th><th>Vence</th><th>Pedidos</th><th>30 d</th><th>Avisos</th><th /></tr></thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.id}>
                <td><a href={`https://${s.slug}.getspoor.tech`} target="_blank" rel="noopener"><b>{s.name}</b></a><div className="muted">{s.slug}.getspoor.tech{s.suspended ? " · suspensa" : ""}</div></td>
                <td>{s.owner_email ?? "—"}</td>
                <td>{s.plan ?? "—"}{Number(s.price) > 0 ? ` · ${money(Number(s.price))}` : ""}</td>
                <td>{s.paid_until ? new Date(`${s.paid_until}T12:00:00-03:00`).toLocaleDateString("pt-BR") : "sem prazo"}{s.paid_until && s.paid_until < new Date().toISOString().slice(0, 10) ? " · vencido" : ""}</td>
                <td>{s.orders}</td><td>{s.orders_30d}</td><td>{s.open_reports}</td>
                <td style={{ whiteSpace: "nowrap" }}><a className="btn ghost sm" href={`/admin/lojas/${s.id}`}>Gerenciar</a> {wa(s) && <a className="btn ghost sm" href={wa(s)!} target="_blank" rel="noopener">Cobrar</a>} <form action={setSuspended} style={{ display: "inline" }}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="value" value={s.suspended ? "0" : "1"} /><button className={`btn sm ${s.suspended ? "" : "danger"}`}>{s.suspended ? "Reativar" : "Suspender"}</button></form></td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={8} className="muted">Nenhuma loja encontrada.</td></tr>}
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
