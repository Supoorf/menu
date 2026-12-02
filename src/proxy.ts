import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { subdomainOf } from "@/lib/domain";

// Renova a sessão do lojista e protege /painel.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const sub = subdomainOf(request.headers.get("host"));
  if (sub && path === "/") {
    // Mesmo host/protocolo da requisição: senão o Next trata como site externo e tenta repassar via proxy.
    const host = request.headers.get("host")!;
    const proto = request.headers.get("x-forwarded-proto") === "https" ? "https" : request.nextUrl.protocol.replace(":", "");
    return NextResponse.rewrite(new URL(`/${sub}${request.nextUrl.search}`, `${proto}://${host}`));
  }
  if (!path.startsWith("/painel") && path !== "/entrar") return NextResponse.next();
  let response = NextResponse.next({ request });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const c of list) request.cookies.set(c.name, c.value);
        response = NextResponse.next({ request });
        for (const c of list) response.cookies.set(c.name, c.value, c.options);
      },
    },
  });
  const { data } = await sb.auth.getUser();
  if (!data.user && request.nextUrl.pathname.startsWith("/painel")) return NextResponse.redirect(new URL("/entrar", request.url));
  return response;
}

export const config = { matcher: ["/", "/painel/:path*", "/entrar"] };
