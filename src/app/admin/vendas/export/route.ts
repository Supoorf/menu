import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const esc = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // evita fórmulas ao abrir no Excel
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: NextRequest) {
  const sb = await supabase();
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) return new NextResponse("Não encontrado", { status: 404 });
  const dias = Math.min(365, Math.max(1, Number(req.nextUrl.searchParams.get("dias")) || 30));
  const { data } = await sb.rpc("admin_orders_export", { p_days: dias });
  const rows = (data ?? []) as { created_at: string; store_name: string; number: number; service_type: string; status: string; total: number }[];
  const fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  const lines = ["Data;Loja;Pedido;Tipo;Status;Total"].concat(rows.map((r) => [fmt.format(new Date(r.created_at)), r.store_name, r.number, r.service_type === "delivery" ? "Entrega" : "Retirada", r.status, String(Number(r.total).toFixed(2)).replace(".", ",")].map(esc).join(";")));
  return new NextResponse("﻿" + lines.join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="vendas-${dias}-dias.csv"`, "Cache-Control": "no-store" } });
}
