"use server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase";

export type R = { error?: string; ok?: string } | null;
const v = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const SITE = process.env.SITE_URL || "https://menu.getspoor.tech";

export async function setSuspended(f: FormData) {
  await (await supabase()).rpc("admin_set_suspended", { p_store: v(f, "id"), p_value: v(f, "value") === "1" });
  revalidatePath("/admin");
}
export async function resolveReport(f: FormData) {
  await (await supabase()).rpc("admin_resolve_report", { p_id: v(f, "id"), p_value: v(f, "value") === "1" });
  revalidatePath("/admin");
}

export async function inviteStore(_: R, f: FormData): Promise<R> {
  const { error } = await (await supabase()).rpc("admin_invite_store", { p_email: v(f, "email"), p_slug: v(f, "slug"), p_name: v(f, "name") });
  revalidatePath("/admin");
  if (!error) return { ok: "Convite criado. Peça para o cliente criar a conta com esse e-mail: a loja aparece no primeiro acesso." };
  const m = error.message;
  if (m.includes("invalid_email")) return { error: "E-mail inválido." };
  if (m.includes("invalid_slug")) return { error: "Endereço inválido ou reservado (2 a 40 letras minúsculas, números ou hífen)." };
  if (m.includes("invalid_name")) return { error: "Digite o nome da loja." };
  if (m.includes("slug_taken")) return { error: "Esse endereço já está em uso." };
  return { error: "Não foi possível criar o convite." };
}
export async function deleteInvite(f: FormData) {
  await (await supabase()).rpc("admin_delete_invite", { p_email: v(f, "email") });
  revalidatePath("/admin");
}

export async function setBilling(_: R, f: FormData): Promise<R> {
  const price = Number(v(f, "price").replace(",", ".") || 0);
  if (!Number.isFinite(price) || price < 0) return { error: "Valor inválido." };
  const { error } = await (await supabase()).rpc("admin_set_billing", { p_store: v(f, "id"), p_plan: v(f, "plan") || "basico", p_price: price, p_paid_until: v(f, "paid_until") || null });
  revalidatePath("/admin", "layout");
  return error ? { error: "Não foi possível salvar." } : { ok: "Plano salvo." };
}
export async function addDays(f: FormData) {
  await (await supabase()).rpc("admin_add_days", { p_store: v(f, "id"), p_days: Number(v(f, "days")) || 30 });
  revalidatePath("/admin", "layout");
}

export async function setAdmin(f: FormData) {
  await (await supabase()).rpc("admin_set_admin", { p_email: v(f, "email"), p_value: v(f, "value") === "1" });
  revalidatePath("/admin/usuarios");
}
export async function sendReset(f: FormData) {
  const sb = await supabase();
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) return;
  // Cliente sem sessão: o link vai por e-mail e não mexe no login do administrador.
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await anon.auth.resetPasswordForEmail(v(f, "email"), { redirectTo: `${SITE}/auth/callback?next=/redefinir` });
  revalidatePath("/admin/usuarios");
}

export async function addPayment(_: R, f: FormData): Promise<R> {
  const amount = Number(v(f, "amount").replace(",", "."));
  const months = Math.floor(Number(v(f, "months") || 1));
  if (!Number.isFinite(amount) || amount < 0 || amount > 100000) return { error: "Valor inválido." };
  if (!Number.isFinite(months) || months < 1 || months > 24) return { error: "Escolha de 1 a 24 meses." };
  const { error } = await (await supabase()).rpc("admin_add_payment", { p_store: v(f, "id"), p_amount: amount, p_months: months, p_note: v(f, "note") });
  revalidatePath("/admin", "layout");
  return error ? { error: "Não foi possível registrar o pagamento." } : { ok: "Pagamento registrado e vencimento atualizado." };
}

export async function setNotice(_: R, f: FormData): Promise<R> {
  const msg = v(f, "message").slice(0, 300);
  const active = v(f, "active") === "on";
  if (active && !msg) return { error: "Escreva a mensagem antes de publicar." };
  const { error } = await (await supabase()).rpc("admin_set_notice", { p_message: msg, p_active: active });
  revalidatePath("/painel", "layout"); revalidatePath("/admin");
  return error ? { error: "Não foi possível salvar o comunicado." } : { ok: active ? "Comunicado publicado para todos os lojistas." : "Comunicado salvo e desligado." };
}

export async function saveAdminTheme(_: R, f: FormData): Promise<R> {
  const { error } = await (await supabase()).rpc("admin_set_theme", { p_color: v(f, "panel"), p_bg: v(f, "panelBg") });
  revalidatePath("/admin", "layout");
  return error ? { error: "Escolha opções válidas." } : { ok: "Aparência salva." };
}

export async function saveBillingMsg(_: R, f: FormData): Promise<R> {
  const { error } = await (await supabase()).rpc("admin_set_billing_msg", { p_msg: v(f, "msg").slice(0, 600) });
  revalidatePath("/admin", "layout");
  return error ? { error: "Não foi possível salvar a mensagem." } : { ok: "Mensagem de cobrança salva." };
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
export async function saveExpense(_: R, f: FormData): Promise<R> {
  const kind = v(f, "kind");
  const amount = Number(v(f, "amount").replace(",", "."));
  if (!["recorrente", "parcelado", "unico"].includes(kind)) return { error: "Escolha o tipo do gasto." };
  if (!v(f, "name")) return { error: "Digite a descrição." };
  if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return { error: "Valor inválido." };
  const due = Math.floor(Number(v(f, "due_day") || 1));
  const inst = Math.floor(Number(v(f, "installments") || 0));
  if (kind !== "unico" && (!MONTH.test(v(f, "month")) || due < 1 || due > 31)) return { error: "Confira o mês e o dia do vencimento." };
  if (kind === "parcelado" && (inst < 2 || inst > 120)) return { error: "Informe de 2 a 120 parcelas." };
  if (kind === "unico" && !/^\d{4}-\d{2}-\d{2}$/.test(v(f, "date"))) return { error: "Informe a data." };
  const { error } = await (await supabase()).rpc("admin_expense_save", {
    p_name: v(f, "name"), p_amount: amount, p_kind: kind, p_category: v(f, "category"), p_due_day: kind === "unico" ? null : due,
    p_month: kind === "unico" ? null : v(f, "month"), p_date: kind === "unico" ? v(f, "date") : null, p_installments: kind === "parcelado" ? inst : null, p_note: v(f, "note"),
  });
  revalidatePath("/admin/gastos");
  return error ? { error: "Não foi possível salvar o gasto." } : { ok: "Gasto adicionado." };
}
export async function payExpense(f: FormData) {
  if (!MONTH.test(v(f, "month"))) return;
  const paid = v(f, "paid") === "1";
  const amount = Number(v(f, "amount").replace(",", "."));
  await (await supabase()).rpc("admin_expense_pay", { p_id: v(f, "id"), p_month: v(f, "month"), p_paid: paid, p_amount: Number.isFinite(amount) && amount >= 0 ? amount : null });
  revalidatePath("/admin/gastos");
}
export async function manageExpense(f: FormData) {
  await (await supabase()).rpc("admin_expense_manage", { p_id: v(f, "id"), p_action: v(f, "action") });
  revalidatePath("/admin/gastos");
}
