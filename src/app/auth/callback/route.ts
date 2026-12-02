import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";

// Troca o código do link do e-mail (confirmação ou recuperação de senha) por uma sessão.
const SITE = process.env.SITE_URL || "https://menu.getspoor.tech";
const NEXT = new Set(["/painel", "/redefinir", "/admin"]);
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = req.nextUrl.searchParams.get("next") ?? "/painel";
  if (code) {
    const sb = await supabase();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(NEXT.has(next) ? next : "/painel", SITE));
  }
  return NextResponse.redirect(new URL("/entrar?erro=link", SITE));
}
