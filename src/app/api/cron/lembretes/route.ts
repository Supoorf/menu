import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";
const SITE = process.env.SITE_URL || "https://menu.getspoor.tech";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

type Row = { store_id: string; store_name: string; email: string; paid_until: string; days_left: number };

function message(r: Row) {
  const date = new Date(`${r.paid_until}T12:00:00-03:00`).toLocaleDateString("pt-BR");
  const lines: Record<number, [string, string]> = {
    7: ["Seu plano vence em 7 dias", `O plano da loja ${r.store_name} vence em ${date}.`],
    3: ["Seu plano vence em 3 dias", `O plano da loja ${r.store_name} vence em ${date}.`],
    0: ["Seu plano vence hoje", `O plano da loja ${r.store_name} vence hoje (${date}). Depois disso o cardápio sai do ar para os clientes.`],
    [-3]: ["Seu plano está vencido", `O plano da loja ${r.store_name} venceu em ${date} e o cardápio está fora do ar para os clientes.`],
  };
  const [subject, text] = lines[r.days_left] ?? ["Aviso sobre seu plano", `Confira o plano da loja ${r.store_name}.`];
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px"><h2>${esc(subject)}</h2><p>${esc(text)}</p><p>Para regularizar, fale com o suporte pelo painel, em <b>Conta e suporte</b>.</p><p><a href="${SITE}/painel/conta">Abrir o painel</a></p></div>`;
  return { subject, html };
}

export async function POST(req: NextRequest) { return run(req); }
export async function GET(req: NextRequest) { return run(req); }

async function run(req: NextRequest) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || !same(given, secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ error: "RESEND_API_KEY não configurada" }, { status: 503 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { data, error } = await sb.rpc("billing_reminders", { p_secret: secret });
  if (error) return NextResponse.json({ error: "rpc" }, { status: 500 });
  const rows = (data ?? []) as Row[];
  const from = process.env.MAIL_FROM || "Spoor Menu <nao-responda@getspoor.tech>";
  let sent = 0, failed = 0;
  for (const r of rows) {
    const { subject, html } = message(r);
    const res = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [r.email], subject, html }) });
    if (res.ok) sent++; else failed++;
  }
  return NextResponse.json({ candidates: rows.length, sent, failed });
}
