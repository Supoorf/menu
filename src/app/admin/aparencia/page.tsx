import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { adminStyle } from "../theme";
import { AdminNav } from "../nav";
import { PanelForm } from "../../painel/aparencia/panel-form";
import { saveAdminTheme } from "../actions";

export const metadata: Metadata = { title: "Aparência · Administração", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AparenciaAdmin() {
  const sb = await supabase();
  const { data: me } = await sb.auth.getUser();
  if (!me.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const { data } = await sb.rpc("admin_my_theme");
  const t = (data && typeof data === "object" ? data : {}) as { panel?: string; panelBg?: "black" | "graphite" | "night" };
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="aparencia" />
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Aparência do administrador</h2>
        <p className="muted">Cor e fundo do seu painel de administração. Só você vê.</p>
        <PanelForm panel={t.panel} bg={t.panelBg} action={saveAdminTheme} />
      </section>
    </div></main>
  );
}
