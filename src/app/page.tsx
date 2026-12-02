import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { subdomainOf } from "@/lib/domain";
import StorePage, { generateMetadata as storeMetadata } from "./[slug]/page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const sub = subdomainOf((await headers()).get("host"));
  return sub ? storeMetadata({ params: Promise.resolve({ slug: sub }) }) : { title: "Cardápio Digital" };
}

export default async function Home() {
  // nome.getspoor.tech mostra o cardápio da loja "nome".
  const sub = subdomainOf((await headers()).get("host"));
  if (sub) return <StorePage params={Promise.resolve({ slug: sub })} />;
  return (
    <main className="center">
      <div className="card" style={{ textAlign: "center" }}>
        <h1 style={{ fontFamily: "var(--font-display)", marginTop: 0 }}>Cardápio Digital</h1>
        <p style={{ color: "var(--muted)" }}>Monte o cardápio da sua loja, compartilhe o link e receba os pedidos pelo WhatsApp.</p>
        <Link className="btn" href="/entrar">Criar meu cardápio</Link>
      </div>
    </main>
  );
}
