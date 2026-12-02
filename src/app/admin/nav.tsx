import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { sair } from "../entrar/actions";

export function AdminNav({ current }: { current: "lojas" | "vendas" | "gastos" | "saude" | "usuarios" | "registro" | "aparencia" }) {
  return (
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
      <nav style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <strong className="adm-brand"><LogoMark size={28} /> Administração</strong>
        <Link className="btn ghost sm" href="/admin" aria-current={current === "lojas" ? "page" : undefined}>Lojas</Link>
        <Link className="btn ghost sm" href="/admin/vendas" aria-current={current === "vendas" ? "page" : undefined}>Vendas</Link>
        <Link className="btn ghost sm" href="/admin/gastos" aria-current={current === "gastos" ? "page" : undefined}>Gastos</Link>
        <Link className="btn ghost sm" href="/admin/saude" aria-current={current === "saude" ? "page" : undefined}>Saúde</Link>
        <Link className="btn ghost sm" href="/admin/usuarios" aria-current={current === "usuarios" ? "page" : undefined}>Usuários</Link>
        <Link className="btn ghost sm" href="/admin/registro" aria-current={current === "registro" ? "page" : undefined}>Registro</Link>
        <Link className="btn ghost sm" href="/admin/aparencia" aria-current={current === "aparencia" ? "page" : undefined}>Aparência</Link>
      </nav>
      <form action={sair}><button className="btn ghost sm">Sair</button></form>
    </header>
  );
}
