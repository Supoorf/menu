import { createClient } from "@supabase/supabase-js";
import { subdomainOf } from "@/lib/domain";

// O Caddy pergunta aqui antes de emitir certificado HTTPS para um subdomínio.
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const domain = new URL(req.url).searchParams.get("domain");
  const sub = subdomainOf(domain);
  if (!sub) return new Response("no", { status: 404 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  const { data } = await sb.from("stores").select("id").eq("slug", sub).maybeSingle();
  return new Response(data ? "ok" : "no", { status: data ? 200 : 404 });
}
