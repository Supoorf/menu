"use server";
import { supabase } from "@/lib/supabase";
import { isOpenNow } from "@/lib/format";
import type { Hours } from "@/lib/types";

export type OrderInput = {
  service_type: "delivery" | "pickup"; customer_name: string; customer_phone: string; address: string; zone_id: string;
  payment_method: string; change_for: string; notes: string; coupon_code: string;
  items: { product_id: string; qty: number; notes: string; options: string[] }[];
};
export type PlaceResult = { ok: true; number: number; total: number; subtotal: number; delivery_fee: number; discount: number } | { ok: false; error: string };

function friendly(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("store_closed")) return "A loja não está recebendo pedidos agora.";
  if (m.includes("invalid_option_count")) return `Escolha as opções obrigatórias de “${msg.split("invalid_option_count:")[1]?.split("\n")[0]?.trim() ?? "um item"}”.`;
  if (m.includes("invalid_option")) return "Uma das opções escolhidas não está mais disponível. Atualize a página.";
  if (m.includes("invalid_product")) return "Um item do carrinho não está mais disponível. Atualize a página.";
  if (m.includes("out_of_stock")) return "Um dos itens acabou de esgotar ou não tem a quantidade pedida. Atualize a página e ajuste o carrinho.";
  if (m.includes("below_min_order")) return "O pedido não atingiu o valor mínimo da loja.";
  if (m.includes("invalid_coupon")) return "Cupom inválido ou expirado.";
  if (m.includes("invalid_zone")) return "Escolha o seu bairro para a entrega.";
  if (m.includes("invalid_address")) return "Digite o endereço completo da entrega.";
  if (m.includes("invalid_phone")) return "Digite um WhatsApp válido, com DDD.";
  if (m.includes("invalid_name")) return "Digite o seu nome.";
  if (m.includes("invalid_service_type")) return "Esse tipo de atendimento não está disponível.";
  return "Não foi possível enviar o pedido. Tente de novo.";
}

export async function quoteCoupon(slug: string, code: string, subtotal: number): Promise<{ valid: boolean; discount?: number; reason?: string }> {
  if (!code.trim()) return { valid: false, reason: "Digite o cupom." };
  const sb = await supabase();
  const { data, error } = await sb.rpc("quote_coupon", { p_slug: slug, p_code: code, p_subtotal: subtotal });
  if (error || !data) return { valid: false, reason: "Não foi possível validar o cupom." };
  return data as { valid: boolean; discount?: number; reason?: string };
}

export async function placeOrder(slug: string, order: OrderInput): Promise<PlaceResult> {
  const sb = await supabase();
  const { data: store } = await sb.from("stores").select("hours, accepting_orders").eq("slug", slug).maybeSingle<{ hours: Hours; accepting_orders: boolean }>();
  if (!store) return { ok: false, error: "Loja não encontrada." };
  if (!store.accepting_orders || !isOpenNow(store.hours)) return { ok: false, error: "A loja está fechada no momento." };
  const { data, error } = await sb.rpc("create_order", { p_slug: slug, p_order: order });
  if (error || !data) return { ok: false, error: friendly(error?.message ?? "") };
  const r = data as { number: number; total: number; subtotal: number; delivery_fee: number; discount: number };
  return { ok: true, number: r.number, total: Number(r.total), subtotal: Number(r.subtotal), delivery_fee: Number(r.delivery_fee), discount: Number(r.discount) };
}

export async function reportStore(slug: string, message: string, contact: string): Promise<{ ok: boolean; error?: string }> {
  const sb = await supabase();
  const { error } = await sb.rpc("report_store", { p_slug: slug, p_message: message, p_contact: contact });
  if (!error) return { ok: true };
  if (error.message.includes("invalid_message")) return { ok: false, error: "Escreva pelo menos algumas palavras (até 600 caracteres)." };
  if (error.message.includes("too_many")) return { ok: false, error: "Muitos envios seguidos. Tente mais tarde." };
  return { ok: false, error: "Não foi possível enviar agora." };
}
