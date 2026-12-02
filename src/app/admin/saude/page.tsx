import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { dateTime } from "@/lib/format";
import { adminStyle } from "../theme";
import { AdminNav } from "../nav";

export const metadata: Metadata = { title: "Saúde · Administração", robots: { index: false } };
export const dynamic = "force-dynamic";

type H = {
  stores: number; open_reports: number; last_order: string | null;
  domains: { id: string; name: string; domain: string }[];
  no_whatsapp: { id: string; name: string }[];
  no_products: { id: string; name: string }[];
  slow_orders: { store_id: string; store: string; number: number; minutes: number }[];
  old_invites: { email: string; slug: string; days: number }[];
  overdue: { id: string; name: string; paid_until: string }[];
};

function Check({ ok, title, hint, children }: { ok: boolean; title: string; hint: string; children?: React.ReactNode }) {
  return (
    <div className="health-row">
      <span className={`health-dot ${ok ? "ok" : "warn"}`} aria-hidden="true" />
      <div style={{ minWidth: 0, flex: 1 }}>
        <b>{title}</b> <span className="muted">· {ok ? "tudo certo" : hint}</span>
        {!ok && <div className="health-items">{children}</div>}
      </div>
    </div>
  );
}

export default async function Saude() {
  const sb = await supabase();
  const { data: me } = await sb.auth.getUser();
  if (!me.user) redirect("/entrar");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) notFound();
  const { data } = await sb.rpc("admin_health");
  const h = data as H | null;
  if (!h) notFound();
  const problems = h.domains.length + h.no_whatsapp.length + h.no_products.length + h.slow_orders.length + h.old_invites.length + h.overdue.length + (h.open_reports > 0 ? 1 : 0);
  const lojaLink = (id: string, name: string) => <Link key={id} className="btn ghost sm" href={`/admin/lojas/${id}`}>{name}</Link>;
  return (
    <main className="app-theme admin-page" style={await adminStyle(sb)}><div className="wrap" style={{ maxWidth: 1000, paddingBlock: 28 }}>
      <AdminNav current="saude" />
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Saúde da plataforma</h2>
        <p className={problems ? "muted" : "ok"}>{problems ? `${problems} ponto${problems > 1 ? "s" : ""} pedindo atenção.` : "Tudo certo por aqui."} Último pedido recebido: {h.last_order ? dateTime(h.last_order) : "nenhum ainda"}.</p>
        <Check ok={h.slow_orders.length === 0} title="Pedidos sem resposta" hint="pendentes há mais de 30 minutos">
          {h.slow_orders.map((o) => <Link key={`${o.store_id}${o.number}`} className="btn ghost sm" href={`/admin/lojas/${o.store_id}`}>{o.store} · pedido {o.number} · {o.minutes} min</Link>)}
        </Check>
        <Check ok={h.overdue.length === 0} title="Planos vencidos" hint="essas lojas estão fora do ar para os clientes">{h.overdue.map((s) => lojaLink(s.id, s.name))}</Check>
        <Check ok={h.domains.length === 0} title="Domínios próprios" hint="aguardando verificação de DNS">{h.domains.map((s) => <Link key={s.id} className="btn ghost sm" href={`/admin/lojas/${s.id}`}>{s.name} · {s.domain}</Link>)}</Check>
        <Check ok={h.no_whatsapp.length === 0} title="WhatsApp cadastrado" hint="lojas sem número: o cliente não consegue enviar o pedido">{h.no_whatsapp.map((s) => lojaLink(s.id, s.name))}</Check>
        <Check ok={h.no_products.length === 0} title="Cardápio com produtos" hint="lojas ativas sem nenhum produto visível">{h.no_products.map((s) => lojaLink(s.id, s.name))}</Check>
        <Check ok={h.old_invites.length === 0} title="Convites" hint="enviados há mais de 7 dias e ainda não aceitos">{h.old_invites.map((i) => <span key={i.email} className="btn ghost sm" style={{ cursor: "default" }}>{i.email} · {i.days} dias</span>)}</Check>
        <Check ok={h.open_reports === 0} title="Avisos reportados" hint={`${h.open_reports} aberto${h.open_reports > 1 ? "s" : ""} na página principal`}>
          <Link className="btn ghost sm" href="/admin">Ver avisos</Link>
        </Check>
      </section>
    </div></main>
  );
}
