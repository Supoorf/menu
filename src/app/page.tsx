import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import { redirect } from "next/navigation";
import { foreignHost, isContasHost, subdomainOf } from "@/lib/domain";
import { supabase } from "@/lib/supabase";
import StorePage, { generateMetadata as storeMetadata } from "./[slug]/page";

export const dynamic = "force-dynamic";

// Loja deste acesso: nome.getspoor.tech ou domínio próprio verificado.
async function slugOfRequest(): Promise<string | null> {
  const host = (await headers()).get("host");
  const sub = subdomainOf(host);
  if (sub) return sub;
  const own = foreignHost(host);
  if (!own) return null;
  const { data } = await (await supabase()).rpc("store_by_domain", { p_host: own });
  return (data as string | null) ?? null;
}

export async function generateMetadata(): Promise<Metadata> {
  const sub = await slugOfRequest();
  return sub ? storeMetadata({ params: Promise.resolve({ slug: sub }) }) : { title: "Cardápio Digital" };
}

export default async function Home() {
  if (isContasHost((await headers()).get("host"))) redirect("/admin/gastos");
  // nome.getspoor.tech mostra o cardápio da loja "nome".
  const sub = await slugOfRequest();
  if (sub) return <StorePage params={Promise.resolve({ slug: sub })} />;
  return (
    <main className="center app-theme">
      <div className="card" style={{ textAlign: "center" }}>
        <Wordmark tagline="Cardápio digital" />
        <p style={{ color: "var(--muted)" }}>Monte o cardápio da sua loja, compartilhe o link e receba os pedidos pelo WhatsApp.</p>
        <Link className="btn" href="/entrar">Criar meu cardápio</Link>
      </div>
    </main>
  );
}
