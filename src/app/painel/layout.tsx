import Link from "next/link";
import { requireStore } from "@/lib/store";
import { sair } from "../entrar/actions";
import Nav from "./nav";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { store } = await requireStore(true);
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
        <header className="content-top"><strong>{store?.name ?? "Nova loja"}</strong>{store && <span className="muted">menu.getspoor.tech/{store.slug}</span>}</header>
        {children}
      </main>
    </div>
  );
}
