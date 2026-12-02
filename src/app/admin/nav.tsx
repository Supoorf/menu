import Link from "next/link";
import { LogoTrail } from "@/components/logo-trail";
import { sair } from "../entrar/actions";

export function AdminNav({ current }: { current: "lojas" | "usuarios" }) {
  return (
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
      <nav style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <strong className="adm-brand"><LogoTrail size={28} /> Administração</strong>
        <Link className="btn ghost sm" href="/admin" aria-current={current === "lojas" ? "page" : undefined}>Lojas</Link>
        <Link className="btn ghost sm" href="/admin/usuarios" aria-current={current === "usuarios" ? "page" : undefined}>Usuários</Link>
      </nav>
      <form action={sair}><button className="btn ghost sm">Sair</button></form>
    </header>
  );
}
