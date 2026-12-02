import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStore } from "@/lib/store";
import { sair } from "../entrar/actions";
import Nav from "./nav";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { sb, store } = await requireStore(true);
  if (!store) { const { data: admin } = await sb.rpc("is_admin"); if (admin) redirect("/admin"); }
  return (
    <div className="shell">
      <aside className="side">
        <div className="side-brand">Cardápio<span>.</span></div>
        <Nav />
        <div className="side-foot">
          {store && <Link className="btn ghost" href={`/${store.slug}`} target="_blank">Ver cardápio</Link>}
          <form action={sair}><button className="btn ghost" style={{ width: "100%" }}>Sair</button></form>
        </div>
      </aside>
      <main className="content">
        <header className="content-top"><strong>{store?.name ?? "Nova loja"}</strong>{store && <span className="muted">{store.slug}.getspoor.tech</span>}</header>
        {children}
      </main>
    </div>
  );
}
