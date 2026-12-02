import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { dateTime } from "@/lib/format";
import { adminStyle } from "@/app/admin/theme";
import { AdminNav } from "../nav";

export const metadata: Metadata = { title: "Registro · Administração", robots: { index: false } };
export const dynamic = "force-dynamic";
type L = { at: string; actor: string; action: string; store_name: string; detail: string };

export default async function Registro() {
  const sb = await supabase();
  const { data: me } = await sb.auth.getUser();
  if (!me.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const { data } = await sb.rpc("admin_activity");
  const rows = (data ?? []) as L[];
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="registro" />
      <section className="card" style={{ overflowX: "auto" }}>
        <h2 style={{ marginTop: 0 }}>Registro de ações</h2>
        <p className="muted">Tudo o que foi feito pelo painel de administração, das 200 ações mais recentes.</p>
        <table className="table">
          <thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Loja</th><th>Detalhes</th></tr></thead>
          <tbody>
            {rows.map((r, i) => <tr key={i}><td style={{ whiteSpace: "nowrap" }}>{dateTime(r.at)}</td><td>{r.actor || "—"}</td><td><b>{r.action}</b></td><td>{r.store_name || "—"}</td><td className="muted">{r.detail}</td></tr>)}
            {!rows.length && <tr><td colSpan={5} className="muted">Nada registrado ainda.</td></tr>}
          </tbody>
        </table>
      </section>
    </div></main>
  );
}
