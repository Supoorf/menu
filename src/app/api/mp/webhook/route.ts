import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** Mercado Pago avisa aqui. Não confiamos no corpo: buscamos o pagamento na API deles e só então confirmamos. */
export async function POST(req: NextRequest) {
  const token = process.env.MP_ACCESS_TOKEN, secret = process.env.CRON_SECRET;
  if (!token || !secret) return NextResponse.json({ error: "não configurado" }, { status: 503 });
  const url = req.nextUrl;
  let body: { type?: string; topic?: string; data?: { id?: string | number } } = {};
  try { body = await req.json(); } catch { /* alguns avisos vêm só na URL */ }
  const kind = body.type ?? body.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const id = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (kind !== "payment" || !/^\d{3,20}$/.test(id)) return NextResponse.json({ ignored: true });

  const res = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return NextResponse.json({ error: "consulta" }, { status: 502 }); // o Mercado Pago tenta de novo
  const p = (await res.json()) as { status?: string; transaction_amount?: number; external_reference?: string; currency_id?: string };
  if (p.status !== "approved" || p.currency_id !== "BRL" || !/^[0-9a-f-]{36}$/.test(p.external_reference ?? "")) return NextResponse.json({ ignored: true });

  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { error } = await sb.rpc("mp_confirm_payment", { p_secret: secret, p_store: p.external_reference, p_amount: Number(p.transaction_amount ?? 0), p_mp_id: id });
  if (error) {
    // valor menor que o plano ou loja inexistente: não adianta tentar de novo
    return NextResponse.json({ error: "recusado" }, { status: /amount_mismatch|not_found/.test(error.message) ? 200 : 500 });
  }
  return NextResponse.json({ ok: true });
}
