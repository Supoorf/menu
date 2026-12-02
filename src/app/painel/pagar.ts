"use server";
import { redirect } from "next/navigation";
import { requireStore } from "@/lib/store";
import type { Result } from "./actions";

const SITE = process.env.SITE_URL || "https://menu.getspoor.tech";

/** Cria o link de pagamento do Mercado Pago para o plano da loja e leva o lojista até ele. */
export async function payPlan(_: Result): Promise<Result> {
  const { sb } = await requireStore();
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return { error: "O pagamento online ainda não está ativado. Fale com o suporte para pagar." };
  const { data } = await sb.rpc("my_checkout");
  const c = ((data ?? []) as { store_id: string; store_name: string; plan: string; price: number }[])[0];
  const price = Number(c?.price ?? 0);
  if (!c || !(price > 0)) return { error: "Seu plano não tem valor definido. Fale com o suporte." };
  let url: string | undefined;
  try {
    const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ title: `Plano ${c.plan} · ${c.store_name} (1 mês)`, quantity: 1, unit_price: price, currency_id: "BRL" }],
        external_reference: c.store_id,
        notification_url: `${SITE}/api/mp/webhook`,
        back_urls: { success: `${SITE}/painel/conta?pago=1`, pending: `${SITE}/painel/conta?pago=1`, failure: `${SITE}/painel/conta` },
        auto_return: "approved",
        statement_descriptor: "SPOOR MENU",
      }),
    });
    if (res.ok) url = ((await res.json()) as { init_point?: string }).init_point;
  } catch { /* cai na mensagem abaixo */ }
  if (!url) return { error: "Não foi possível abrir o pagamento agora. Tente de novo em instantes." };
  redirect(url);
}
