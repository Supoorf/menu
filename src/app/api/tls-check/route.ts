import { createClient } from "@supabase/supabase-js";
import { foreignHost, isContasHost, subdomainOf } from "@/lib/domain";

// O Caddy pergunta aqui antes de emitir certificado HTTPS para um subdomínio.
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const domain = new URL(req.url).searchParams.get("domain");
  if (isContasHost(domain)) return new Response("ok");
  const sub = subdomainOf(domain);
  const own = foreignHost(domain);
  if (!sub && !own) return new Response("no", { status: 404 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  if (own) {
    const { data } = await sb.rpc("store_by_domain", { p_host: own });
    return new Response(data ? "ok" : "no", { status: data ? 200 : 404 });
  }
  const { data } = await sb.from("stores").select("id").eq("slug", sub as string).maybeSingle();
  return new Response(data ? "ok" : "no", { status: data ? 200 : 404 });
}
