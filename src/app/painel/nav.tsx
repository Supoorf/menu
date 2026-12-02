"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/painel", label: "Pedidos" },
  { href: "/painel/cardapio", label: "Cardápio" },
  { href: "/painel/clientes", label: "Clientes" },
  { href: "/painel/cupons", label: "Cupons" },
  { href: "/painel/relatorios", label: "Relatórios" },
  { href: "/painel/aparencia", label: "Aparência" },
  { href: "/painel/configuracoes", label: "Configurações" },
  { href: "/painel/ajuda", label: "Ajuda" },
  { href: "/painel/conta", label: "Conta e suporte" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="side-nav" aria-label="Painel">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} aria-current={(i.href === "/painel" ? path === i.href : path.startsWith(i.href)) ? "page" : undefined}>{i.label}</Link>
      ))}
    </nav>
  );
}
