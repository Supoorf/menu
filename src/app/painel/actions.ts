"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { resolve4 } from "node:dns/promises";
import { CORNERS, FONT_KEYS, HEADERS, HEX, LAYOUTS } from "@/lib/theme";
import { DOMAIN_RE, RESERVED, ROOT_DOMAIN, SERVER_IP } from "@/lib/domain";
import type { Hours, OrderStatus } from "@/lib/types";

export type Result = { error?: string; ok?: string } | null;
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(text(f, k).replace(",", "."));
const lines = (s: string) => s.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean);
const fail = (e: unknown): Result => ({ error: e instanceof Error ? e.message : "Erro inesperado." });

async function upload(sb: Awaited<ReturnType<typeof supabase>>, userId: string, file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024) throw new Error("A imagem precisa ser JPG, PNG ou WebP de até 3 MB.");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${randomUUID()}.${ext}`;
  const { error } = await sb.storage.from("media").upload(path, file, { contentType: file.type });
  if (error) throw new Error("Não foi possível enviar a imagem.");
  return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
}

/* ---------- loja ---------- */
export async function saveStore(_: Result, f: FormData): Promise<Result> {
  try {
    const { sb, user, store } = await requireStore(true);
    const slug = text(f, "slug").toLowerCase();
    if (!/^[a-z0-9-]{2,40}$/.test(slug)) return { error: "O link deve ter de 2 a 40 letras minúsculas, números ou hífen." };
    if (RESERVED.has(slug)) return { error: "Esse link é reservado. Escolha outro." };
    const whatsapp = text(f, "whatsapp").replace(/\D/g, "");
    if (whatsapp && !/^55\d{10,11}$/.test(whatsapp)) return { error: "WhatsApp no formato 55 + DDD + número (ex.: 5518999999999)." };
    const hours: Hours = {};
    for (let d = 0; d < 7; d++) {
      const open = text(f, `h${d}_open`), close = text(f, `h${d}_close`), closed = f.get(`h${d}_closed`) === "on";
      if (closed) hours[String(d)] = null;
      else if (open && close) hours[String(d)] = { open, close };
    }
    const service_types = ["delivery", "pickup"].filter((t) => f.get(`svc_${t}`) === "on");
    if (!service_types.length) return { error: "Escolha pelo menos entrega ou retirada." };
    const row: Record<string, unknown> = {
      slug, name: text(f, "name") || "Minha loja", whatsapp, instagram: text(f, "instagram").replace(/^@/, ""), open_text: text(f, "open_text"),
      info: lines(text(f, "info")), payments: lines(text(f, "payments")), hours, service_types,
      min_order: Math.max(0, num(f, "min_order") || 0), delivery_fee: Math.min(1000, Math.max(0, num(f, "delivery_fee") || 0)), accepting_orders: f.get("accepting_orders") === "on",
    };
    const logo = await upload(sb, user.id, f.get("logo"));
    const cover = await upload(sb, user.id, f.get("cover"));
    if (logo) row.logo_url = logo;
    if (cover) row.cover_url = cover;
    const { error } = store ? await sb.from("stores").update(row).eq("id", store.id) : await sb.from("stores").insert({ ...row, owner_id: user.id });
    if (error) return { error: error.code === "23505" ? "Esse link já está em uso. Escolha outro." : "Não foi possível salvar a loja." };
    revalidatePath("/painel", "layout"); revalidatePath(`/${slug}`);
    return { ok: "Loja salva." };
  } catch (e) { return fail(e); }
}

/* ---------- categorias ---------- */
export async function addCategory(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const name = text(f, "name");
  if (!name) return { error: "Digite o nome da categoria." };
  const { count } = await sb.from("categories").select("id", { count: "exact", head: true }).eq("store_id", store.id);
  const { error } = await sb.from("categories").insert({ store_id: store.id, name, position: count ?? 0 });
  if (error) return { error: "Não foi possível criar a categoria." };
  revalidatePath("/painel/cardapio"); return { ok: "Categoria criada." };
}
export async function deleteCategory(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("categories").delete().eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel/cardapio");
}

/* ---------- produtos ---------- */
export async function saveProduct(_: Result, f: FormData): Promise<Result> {
  try {
    const { sb, user, store } = await requireStore();
    const name = text(f, "name"), price = num(f, "price");
    if (!name || !Number.isFinite(price) || price < 0) return { error: "Informe o nome e um preço válido." };
    const row: Record<string, unknown> = { name, description: text(f, "description"), price, category_id: text(f, "category_id") || null, active: f.get("active") === "on" };
    const stockRaw = text(f, "stock");
    if (stockRaw === "") row.stock = null;
    else {
      const st = Math.floor(Number(stockRaw));
      if (!Number.isFinite(st) || st < 0 || st > 100000) return { error: "O estoque deve ser um número de 0 a 100000, ou deixe em branco para não controlar." };
      row.stock = st;
    }
    const img = await upload(sb, user.id, f.get("image"));
    if (img) row.image_url = img;
    const id = text(f, "id");
    let productId = id;
    if (id) {
      const { error } = await sb.from("products").update(row).eq("id", id).eq("store_id", store.id);
      if (error) return { error: "Não foi possível salvar o produto." };
    } else {
      const { data, error } = await sb.from("products").insert({ ...row, store_id: store.id }).select("id").single();
      if (error || !data) return { error: "Não foi possível criar o produto." };
      productId = data.id;
    }
    // Grupos de opções ligados a este produto (só os da própria loja).
    const wanted = f.getAll("groups").map(String);
    const { data: mine } = await sb.from("option_groups").select("id").eq("store_id", store.id);
    const valid = new Set((mine ?? []).map((g) => g.id));
    await sb.from("product_option_groups").delete().eq("product_id", productId);
    const links = wanted.filter((g) => valid.has(g)).map((group_id) => ({ product_id: productId, group_id }));
    if (links.length) await sb.from("product_option_groups").insert(links);
    revalidatePath("/painel/cardapio"); revalidatePath(`/${store.slug}`);
    return { ok: id ? "Produto atualizado." : "Produto criado." };
  } catch (e) { return fail(e); }
}
export async function toggleProduct(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("products").update({ active: text(f, "active") === "1" }).eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel/cardapio"); revalidatePath(`/${store.slug}`);
}
export async function deleteProduct(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("products").delete().eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel/cardapio"); revalidatePath(`/${store.slug}`);
}

/* ---------- opções (tamanho, adicionais…) ---------- */
export async function addGroup(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const name = text(f, "name");
  const min = Math.max(0, Math.floor(num(f, "min") || 0));
  const max = Math.max(1, Math.floor(num(f, "max") || 1));
  if (!name) return { error: "Digite o nome do grupo (ex.: Tamanho)." };
  if (min > max) return { error: "O mínimo não pode ser maior que o máximo." };
  const { count } = await sb.from("option_groups").select("id", { count: "exact", head: true }).eq("store_id", store.id);
  const { error } = await sb.from("option_groups").insert({ store_id: store.id, name, min_select: min, max_select: max, position: count ?? 0 });
  if (error) return { error: "Não foi possível criar o grupo." };
  revalidatePath("/painel/cardapio"); return { ok: "Grupo criado." };
}
export async function deleteGroup(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("option_groups").delete().eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel/cardapio"); revalidatePath(`/${store.slug}`);
}
export async function addOption(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const group = text(f, "group_id"), name = text(f, "name"), price = num(f, "price") || 0;
  if (!name || price < 0) return { error: "Informe o nome e um valor válido." };
  const { data: g } = await sb.from("option_groups").select("id").eq("id", group).eq("store_id", store.id).maybeSingle();
  if (!g) return { error: "Grupo não encontrado." };
  const { count } = await sb.from("options").select("id", { count: "exact", head: true }).eq("group_id", group);
  const { error } = await sb.from("options").insert({ group_id: group, name, price_delta: price, position: count ?? 0 });
  if (error) return { error: "Não foi possível adicionar a opção." };
  revalidatePath("/painel/cardapio"); revalidatePath(`/${store.slug}`); return { ok: "Opção adicionada." };
}
export async function deleteOption(f: FormData) {
  const { sb, store } = await requireStore();
  // RLS já limita ao dono; a conferência do grupo evita apagar opção de outra loja.
  const { data: o } = await sb.from("options").select("id, option_groups!inner(store_id)").eq("id", text(f, "id")).eq("option_groups.store_id", store.id).maybeSingle();
  if (o) await sb.from("options").delete().eq("id", o.id);
  revalidatePath("/painel/cardapio"); revalidatePath(`/${store.slug}`);
}

/* ---------- entrega por bairro ---------- */
export async function addZone(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const name = text(f, "name"), fee = num(f, "fee") || 0;
  if (!name || fee < 0) return { error: "Informe o bairro e uma taxa válida." };
  const { count } = await sb.from("delivery_zones").select("id", { count: "exact", head: true }).eq("store_id", store.id);
  const { error } = await sb.from("delivery_zones").insert({ store_id: store.id, name, fee, position: count ?? 0 });
  if (error) return { error: "Não foi possível adicionar." };
  revalidatePath("/painel/configuracoes"); revalidatePath(`/${store.slug}`); return { ok: "Bairro adicionado." };
}
export async function deleteZone(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("delivery_zones").delete().eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel/configuracoes"); revalidatePath(`/${store.slug}`);
}

/* ---------- cupons ---------- */
export async function addCoupon(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const code = text(f, "code").toUpperCase().replace(/\s+/g, "");
  const kind = text(f, "kind") === "fixed" ? "fixed" : "percent";
  const value = num(f, "value");
  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return { error: "Código com 3 a 20 letras ou números." };
  if (!(value > 0) || (kind === "percent" && value > 100)) return { error: "Informe um desconto válido." };
  const max = text(f, "max_uses");
  const { error } = await sb.from("coupons").insert({ store_id: store.id, code, kind, value, min_order: Math.max(0, num(f, "min_order") || 0), max_uses: max ? Math.max(1, Math.floor(Number(max))) : null });
  if (error) return { error: error.code === "23505" ? "Já existe um cupom com esse código." : "Não foi possível criar o cupom." };
  revalidatePath("/painel/cupons"); return { ok: "Cupom criado." };
}
export async function toggleCoupon(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("coupons").update({ active: text(f, "active") === "1" }).eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel/cupons");
}
export async function deleteCoupon(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("coupons").delete().eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel/cupons");
}

/* ---------- pedidos ---------- */
const STATUSES: OrderStatus[] = ["pending", "preparing", "out", "done", "rejected"];
export async function setOrderStatus(f: FormData) {
  const { sb, store } = await requireStore();
  const status = text(f, "status") as OrderStatus;
  if (!STATUSES.includes(status)) return;
  await sb.from("orders").update({ status }).eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel");
}
export async function setOrderPaid(f: FormData) {
  const { sb, store } = await requireStore();
  await sb.from("orders").update({ paid: text(f, "paid") === "1" }).eq("id", text(f, "id")).eq("store_id", store.id);
  revalidatePath("/painel");
}

/* ---------- conta e suporte ---------- */
export async function changePassword(_: Result, f: FormData): Promise<Result> {
  const { sb } = await requireStore(true);
  const a = text(f, "password"), b = text(f, "confirm");
  if (a.length < 6) return { error: "A senha precisa ter pelo menos 6 caracteres." };
  if (a !== b) return { error: "As senhas não são iguais." };
  const { error } = await sb.auth.updateUser({ password: a });
  return error ? { error: "Não foi possível trocar a senha." } : { ok: "Senha alterada." };
}
export async function reportToAdmin(_: Result, f: FormData): Promise<Result> {
  const { sb } = await requireStore();
  const { error } = await sb.rpc("report_from_store", { p_message: text(f, "message") });
  if (!error) return { ok: "Enviado. Responderemos assim que possível." };
  if (error.message.includes("invalid_message")) return { error: "Descreva o problema (de 5 a 600 caracteres)." };
  if (error.message.includes("too_many")) return { error: "Muitos envios seguidos. Tente mais tarde." };
  return { error: "Não foi possível enviar agora." };
}

/* ---------- domínio próprio ---------- */
export async function saveDomain(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const d = text(f, "domain").toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (d && (!DOMAIN_RE.test(d) || d === ROOT_DOMAIN || d.endsWith(`.${ROOT_DOMAIN}`))) return { error: "Digite um domínio seu, como cardapio.minhaloja.com.br." };
  const { error } = await sb.from("stores").update({ custom_domain: d || null }).eq("id", store.id);
  if (error) return { error: "Não foi possível salvar o domínio." };
  revalidatePath("/painel/configuracoes");
  return { ok: d ? "Domínio salvo. Agora aponte o DNS e clique em Verificar." : "Domínio removido." };
}
export async function verifyDomain(_: Result): Promise<Result> {
  const { sb, store } = await requireStore();
  if (!store.custom_domain) return { error: "Salve o domínio primeiro." };
  let ips: string[] = [];
  try { ips = await resolve4(store.custom_domain); } catch { /* ainda sem registro */ }
  if (!ips.includes(SERVER_IP)) return { error: ips.length ? `O domínio aponta para ${ips.join(", ")}, e deveria apontar para ${SERVER_IP}.` : "Ainda não encontramos o apontamento. O DNS pode levar de alguns minutos a horas." };
  const { data } = await sb.rpc("confirm_domain", { p_store: store.id, p_secret: process.env.DOMAIN_SECRET ?? "" });
  if (!data) return { error: "Não foi possível confirmar agora (o domínio pode já estar em uso por outra loja)." };
  revalidatePath("/painel/configuracoes");
  return { ok: "Domínio verificado! O certificado HTTPS é criado no primeiro acesso." };
}

/* ---------- aparência ---------- */
export async function saveTheme(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const mode = text(f, "mode"), font = text(f, "font"), accent = text(f, "accent").toLowerCase();
  const addStyle = text(f, "addStyle"), addColor = text(f, "addColor").toLowerCase();
  const layout = text(f, "layout"), header = text(f, "header"), corners = text(f, "corners");
  if (!["dark", "light", "auto"].includes(mode) || !(FONT_KEYS as string[]).includes(font) || (accent && !HEX.test(accent)) || !["circle", "square"].includes(addStyle) || (addColor && !HEX.test(addColor)) || !(layout in LAYOUTS) || !(header in HEADERS) || !(corners in CORNERS)) return { error: "Escolha opções válidas." };
  const { error } = await sb.from("stores").update({ theme: { ...((store.theme as object | null) ?? {}), mode, font, layout, header, corners, addStyle, addColor: addColor || null, ...(accent ? { accent } : {}) } }).eq("id", store.id);
  if (error) return { error: "Não foi possível salvar." };
  revalidatePath(`/${store.slug}`); revalidatePath("/painel", "layout");
  return { ok: "Aparência salva. Já está no ar no seu cardápio." };
}

export async function savePanel(_: Result, f: FormData): Promise<Result> {
  const { sb, store } = await requireStore();
  const panel = text(f, "panel").toLowerCase(), bg = text(f, "panelBg");
  if (!HEX.test(panel) || !["black", "graphite", "night"].includes(bg)) return { error: "Escolha opções válidas." };
  const { error } = await sb.from("stores").update({ theme: { ...((store.theme as object | null) ?? {}), panel, panelBg: bg } }).eq("id", store.id);
  if (error) return { error: "Não foi possível salvar." };
  revalidatePath("/painel", "layout");
  return { ok: "Aparência do painel salva." };
}
