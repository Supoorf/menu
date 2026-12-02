import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { dateTime } from "@/lib/format";
import { adminStyle } from "@/app/admin/theme";
import { AdminNav } from "../nav";
import { sendReset, setAdmin } from "../actions";

export const metadata: Metadata = { title: "Usuários · Administração", robots: { index: false } };
export const dynamic = "force-dynamic";
type U = { id: string; email: string; created_at: string; last_sign_in_at: string | null; confirmed: boolean; is_admin: boolean; store_name: string | null; store_slug: string | null };

export default async function Usuarios() {
  const sb = await supabase();
  const { data: me } = await sb.auth.getUser();
  if (!me.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const { data } = await sb.rpc("admin_users");
  const users = (data ?? []) as U[];
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="usuarios" />
      <section className="card" style={{ overflowX: "auto" }}>
        <h2 style={{ marginTop: 0 }}>Contas ({users.length})</h2>
        <table className="table">
          <thead><tr><th>E-mail</th><th>Loja</th><th>Criada</th><th>Último acesso</th><th>Situação</th><th /></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td>{u.email}{u.is_admin ? " · admin" : ""}</td>
              <td>{u.store_name ? `${u.store_name} (${u.store_slug})` : "—"}</td>
              <td>{dateTime(u.created_at)}</td>
              <td>{u.last_sign_in_at ? dateTime(u.last_sign_in_at) : "nunca"}</td>
              <td>{u.confirmed ? "confirmada" : "e-mail não confirmado"}</td>
              <td style={{ whiteSpace: "nowrap" }}>
                <form action={sendReset} style={{ display: "inline" }}><input type="hidden" name="email" value={u.email} /><button className="btn ghost sm">Enviar link de senha</button></form>{" "}
                {u.id !== me.user.id && <form action={setAdmin} style={{ display: "inline" }}><input type="hidden" name="email" value={u.email} /><input type="hidden" name="value" value={u.is_admin ? "0" : "1"} /><button className={`btn ghost sm`}>{u.is_admin ? "Remover admin" : "Tornar admin"}</button></form>}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </div></main>
  );
}
