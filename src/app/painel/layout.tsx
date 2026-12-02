import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStore } from "@/lib/store";
import { sair } from "../entrar/actions";
import Nav from "./nav";
import SideMenu from "./side-menu";
import { BRAND } from "@/lib/brand";
import { panelVars, readTheme } from "@/lib/theme";
import { LogoMark } from "@/components/logo-mark";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { sb, store } = await requireStore(true);
  if (!store) { const { data: admin } = await sb.rpc("is_admin"); if (admin) redirect("/admin"); }
  const { data: bill } = store ? await sb.rpc("my_billing") : { data: null };
  const { data: notice } = await sb.rpc("current_notice");
  const b = (bill as { plan: string; paid_until: string | null }[] | null)?.[0];
  const days = b?.paid_until ? Math.ceil((new Date(`${b.paid_until}T23:59:59-03:00`).getTime() - Date.now()) / 86400_000) : null;
  return (
    <div className="shell app-theme" style={panelVars(readTheme(store?.theme).panel, readTheme(store?.theme).panelBg) as React.CSSProperties}>
      <aside className="side">
        <div className="side-brand"><LogoMark size={30} /><span>{BRAND.name}<small>{BRAND.product}</small></span></div>
        <SideMenu>
        <Nav />
        <div className="side-foot">
          {store && <Link className="btn ghost" href={`/${store.slug}`} target="_blank">Ver cardápio</Link>}
          <form action={sair}><button className="btn ghost" style={{ width: "100%" }}>Sair</button></form>
        </div>
        </SideMenu>
      </aside>
      <main className="content">
        <header className="content-top"><strong>{store?.name ?? "Nova loja"}</strong>{store && <span className="muted">{store.slug}.getspoor.tech</span>}</header>
        {typeof notice === "string" && notice && <p className="notice" role="status">{notice}</p>}
        {days !== null && days <= 5 && <p className={days < 0 ? "err" : "ok"} role="status" style={{ marginBottom: 12 }}>{process.env.MP_ACCESS_TOKEN && <Link href="/painel/conta" style={{ float: "right", fontWeight: 700 }}>Pagar agora</Link>}{days < 0 ? "Seu plano venceu e o cardápio está fora do ar para os clientes. Fale com o suporte em Conta e suporte para voltar ao ar." : `Seu plano vence em ${days <= 0 ? "hoje" : `${days} dia${days > 1 ? "s" : ""}`}.`}</p>}
        {children}
      </main>
    </div>
  );
}
