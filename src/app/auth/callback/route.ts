import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";

// Confirmação de conta e recuperação de senha. Aceita o link por token (funciona em qualquer aparelho)
// e o link por código (PKCE, só no mesmo navegador de quem pediu).
const SITE = process.env.SITE_URL || "https://menu.getspoor.tech";
const NEXT = new Set(["/painel", "/redefinir", "/admin"]);
const TYPES = new Set(["signup", "recovery", "email", "invite", "magiclink", "email_change"]);

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const next = q.get("next") ?? "/painel";
  const dest = new URL(NEXT.has(next) ? next : "/painel", SITE);
  const sb = await supabase();
  const hash = q.get("token_hash"), type = q.get("type");
  if (hash && type && TYPES.has(type)) {
    const { error } = await sb.auth.verifyOtp({ token_hash: hash, type: type as EmailOtpType });
    if (!error) return NextResponse.redirect(dest);
  }
  const code = q.get("code");
  if (code) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(dest);
  }
  return NextResponse.redirect(new URL("/entrar?erro=link", SITE));
}
