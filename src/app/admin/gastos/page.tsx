import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { money } from "@/lib/format";
import { adminStyle } from "../theme";
import { AdminNav } from "../nav";
import { manageExpense, payExpense } from "../actions";
import { ExpenseForm } from "./expense-form";

export const metadata: Metadata = { title: "Gastos · Administração", robots: { index: false } };
export const dynamic = "force-dynamic";

type Item = { id: string; name: string; kind: "unico" | "recorrente" | "parcelado"; category: string; due_day: number | null; note: string; amount: number; paid: boolean; paid_at: string | null; parcela: number | null; installments: number | null };
type G = {
  month: string; items: Item[]; total: number; paid: number; revenue: number;
  by_category: { category: string; total: number }[];
  recurring: { id: string; name: string; amount: number; due_day: number; category: string; active: boolean }[];
};
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const shift = (m: string, d: number) => { const [y, mo] = m.split("-").map(Number); const t = new Date(Date.UTC(y, mo - 1 + d, 1)); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`; };
const label = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`;

export default async function Gastos({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const sp = await searchParams;
  const now = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const cur = now.slice(0, 7);
  const m = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.m ?? "") ? sp.m! : cur;
  const sb = await supabase();
  const { data: me } = await sb.auth.getUser();
  if (!me.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const { data } = await sb.rpc("admin_gastos", { p_month: m });
  const g = data as G | null;
  if (!g) notFound();
  const total = Number(g.total), paid = Number(g.paid), revenue = Number(g.revenue);
  const pending = total - paid, profit = revenue - total;
  const top = Math.max(1, revenue, total);
  const maxCat = Math.max(1, ...g.by_category.map((c) => Number(c.total)));
  const todayDay = Number(now.slice(8, 10));
  const late = (i: Item) => !i.paid && i.kind !== "unico" && i.due_day !== null && (m < cur || (m === cur && i.due_day < todayDay));
  const kindLabel = (i: Item) => (i.kind === "parcelado" ? `Parcela ${i.parcela}/${i.installments}` : i.kind === "recorrente" ? "Fixo mensal" : "Avulso");
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="gastos" />
      <div className="month-nav">
        <Link className="btn ghost sm" href={`/admin/gastos?m=${shift(m, -1)}`} aria-label="Mês anterior">‹</Link>
        <strong style={{ textTransform: "capitalize" }}>{label(m)}</strong>
        <Link className="btn ghost sm" href={`/admin/gastos?m=${shift(m, 1)}`} aria-label="Próximo mês">›</Link>
        {m !== cur && <Link className="btn ghost sm" href="/admin/gastos">Hoje</Link>}
      </div>

      <div className="kpis">
        <div className="kpi"><small>Recebido dos lojistas</small><strong>{money(revenue)}</strong></div>
        <div className="kpi"><small>Gastos do mês</small><strong>{money(total)}</strong></div>
        <div className="kpi"><small>Já pago</small><strong>{money(paid)}</strong></div>
        <div className="kpi"><small>A pagar</small><strong>{money(pending)}</strong></div>
        <div className="kpi"><small>Resultado</small><strong className={profit < 0 ? "neg" : "pos"}>{money(profit)}</strong></div>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Receita × gastos</h2>
        <div className="bars">
          <div className="bar-row"><span className="muted">Receita</span><div className="bar-track"><div className="bar-fill" style={{ width: `${(revenue / top) * 100}%` }} /></div><span>{money(revenue)}</span></div>
          <div className="bar-row"><span className="muted">Gastos</span><div className="bar-track"><div className="bar-fill cost" style={{ width: `${(total / top) * 100}%` }} /></div><span>{money(total)}</span></div>
        </div>
      </section>

      <section className="card" style={{ marginBottom: 16, overflowX: "auto" }}>
        <h2 style={{ marginTop: 0 }}>Contas do mês</h2>
        <table className="table">
          <thead><tr><th>Descrição</th><th>Tipo</th><th>Vence</th><th>Valor</th><th>Situação</th><th /></tr></thead>
          <tbody>
            {g.items.map((i) => (
              <tr key={i.id} style={{ opacity: i.paid ? 0.7 : 1 }}>
                <td><b>{i.name}</b><div className="muted">{i.category}{i.note ? ` · ${i.note}` : ""}</div></td>
                <td>{kindLabel(i)}</td>
                <td>{i.due_day ? `dia ${i.due_day}` : "—"}</td>
                <td>
                  {i.paid ? money(Number(i.amount)) : (
                    <form action={payExpense} className="pay-form">
                      <input type="hidden" name="id" value={i.id} /><input type="hidden" name="month" value={m} /><input type="hidden" name="paid" value="1" />
                      <input name="amount" inputMode="decimal" defaultValue={String(i.amount).replace(".", ",")} aria-label={`Valor pago de ${i.name}`} />
                      <button className="btn sm">Pagar</button>
                    </form>
                  )}
                </td>
                <td>{i.paid ? <span className="badge done">Pago{i.paid_at ? ` em ${new Date(`${i.paid_at}T12:00:00-03:00`).toLocaleDateString("pt-BR")}` : ""}</span> : late(i) ? <span className="badge rejected">Atrasada</span> : <span className="badge pending">A pagar</span>}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {i.paid && <form action={payExpense} style={{ display: "inline" }}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="month" value={m} /><input type="hidden" name="paid" value="0" /><button className="btn ghost sm">Desfazer</button></form>}
                  {i.kind !== "recorrente" && <form action={manageExpense} style={{ display: "inline", marginLeft: 6 }}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="action" value="delete" /><button className="btn ghost sm danger" aria-label={`Excluir ${i.name}`}>Excluir</button></form>}
                </td>
              </tr>
            ))}
            {!g.items.length && <tr><td colSpan={6} className="muted">Nenhuma conta neste mês. Adicione abaixo.</td></tr>}
          </tbody>
        </table>
      </section>

      {g.by_category.length > 0 && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 style={{ marginTop: 0 }}>Gastos por categoria</h2>
          <div className="bars">
            {g.by_category.map((c) => <div className="bar-row" key={c.category}><span className="muted">{c.category}</span><div className="bar-track"><div className="bar-fill cost" style={{ width: `${(Number(c.total) / maxCat) * 100}%` }} /></div><span>{money(Number(c.total))}</span></div>)}
          </div>
        </section>
      )}

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Novo gasto</h2>
        <ExpenseForm month={m} />
      </section>

      <section className="card" style={{ overflowX: "auto" }}>
        <h2 style={{ marginTop: 0 }}>Gastos fixos cadastrados</h2>
        <p className="muted">Entram todo mês até você pausar. Pausar não apaga o histórico.</p>
        <table className="table">
          <thead><tr><th>Descrição</th><th>Categoria</th><th>Vence</th><th>Valor</th><th /></tr></thead>
          <tbody>
            {g.recurring.map((r) => (
              <tr key={r.id} style={{ opacity: r.active ? 1 : 0.5 }}>
                <td><b>{r.name}</b>{r.active ? "" : " (pausado)"}</td><td>{r.category}</td><td>dia {r.due_day}</td><td>{money(Number(r.amount))}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <form action={manageExpense} style={{ display: "inline" }}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value={r.active ? "pause" : "resume"} /><button className="btn ghost sm">{r.active ? "Pausar" : "Retomar"}</button></form>
                  <form action={manageExpense} style={{ display: "inline", marginLeft: 6 }}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value="delete" /><button className="btn ghost sm danger">Excluir</button></form>
                </td>
              </tr>
            ))}
            {!g.recurring.length && <tr><td colSpan={5} className="muted">Nenhum gasto fixo ainda.</td></tr>}
          </tbody>
        </table>
      </section>
    </div></main>
  );
}
