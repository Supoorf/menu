"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase";

type Result = { error?: string; ok?: string };
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const lines = (s: string) => s.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean);

async function me() {
  const sb = await supabase();
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("not_authenticated");
  const { data: store } = await sb.from("stores").select("id, owner_id").eq("owner_id", data.user.id).maybeSingle();
  return { sb, user: data.user, store };
}

async function upload(sb: Awaited<ReturnType<typeof supabase>>, userId: string, file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024) throw new Error("A imagem precisa ser JPG, PNG ou WebP de até 3 MB.");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${randomUUID()}.${ext}`;
  const { error } = await sb.storage.from("media").upload(path, file, { contentType: file.type });
  if (error) throw new Error("Não foi possível enviar a imagem.");
  return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
}

export async function saveStore(_: Result | null, f: FormData): Promise<Result> {
  try {
    const { sb, user, store } = await me();
    const slug = text(f, "slug").toLowerCase();
    if (!/^[a-z0-9-]{2,40}$/.test(slug)) return { error: "O link deve ter de 2 a 40 letras minúsculas, números ou hífen." };
    const whatsapp = text(f, "whatsapp").replace(/\D/g, "");
    if (whatsapp && !/^55\d{10,11}$/.test(whatsapp)) return { error: "WhatsApp no formato 55 + DDD + número (ex.: 5518999999999)." };
    const row: Record<string, unknown> = {
      slug, name: text(f, "name") || "Minha loja", whatsapp,
      instagram: text(f, "instagram").replace(/^@/, ""), open_text: text(f, "open_text"),
      info: lines(text(f, "info")), payments: lines(text(f, "payments")),
    };
    const logo = await upload(sb, user.id, f.get("logo"));
    const cover = await upload(sb, user.id, f.get("cover"));
    if (logo) row.logo_url = logo;
    if (cover) row.cover_url = cover;
    const { error } = store ? await sb.from("stores").update(row).eq("id", store.id) : await sb.from("stores").insert({ ...row, owner_id: user.id });
    if (error) return { error: error.code === "23505" ? "Esse link já está em uso. Escolha outro." : "Não foi possível salvar a loja." };
    revalidatePath("/painel"); revalidatePath(`/${slug}`);
    return { ok: "Loja salva." };
  } catch (e) { return { error: e instanceof Error ? e.message : "Erro inesperado." }; }
}

export async function addCategory(_: Result | null, f: FormData): Promise<Result> {
  const { sb, store } = await me();
  const name = text(f, "name");
  if (!store) return { error: "Salve os dados da loja primeiro." };
  if (!name) return { error: "Digite o nome da categoria." };
  const { count } = await sb.from("categories").select("id", { count: "exact", head: true }).eq("store_id", store.id);
  const { error } = await sb.from("categories").insert({ store_id: store.id, name, position: count ?? 0 });
  if (error) return { error: "Não foi possível criar a categoria." };
  revalidatePath("/painel"); return { ok: "Categoria criada." };
}

export async function deleteCategory(f: FormData) {
  const { sb } = await me();
  await sb.from("categories").delete().eq("id", text(f, "id"));
  revalidatePath("/painel");
}

export async function saveProduct(_: Result | null, f: FormData): Promise<Result> {
  try {
    const { sb, user, store } = await me();
    if (!store) return { error: "Salve os dados da loja primeiro." };
    const name = text(f, "name");
    const price = Number(text(f, "price").replace(",", "."));
    if (!name || !Number.isFinite(price) || price < 0) return { error: "Informe o nome e um preço válido." };
    const row: Record<string, unknown> = { name, description: text(f, "description"), price, category_id: text(f, "category_id") || null, active: f.get("active") === "on" };
    const img = await upload(sb, user.id, f.get("image"));
    if (img) row.image_url = img;
    const id = text(f, "id");
    const { error } = id ? await sb.from("products").update(row).eq("id", id) : await sb.from("products").insert({ ...row, store_id: store.id });
    if (error) return { error: "Não foi possível salvar o produto." };
    revalidatePath("/painel"); return { ok: id ? "Produto atualizado." : "Produto criado." };
  } catch (e) { return { error: e instanceof Error ? e.message : "Erro inesperado." }; }
}

export async function deleteProduct(f: FormData) {
  const { sb } = await me();
  await sb.from("products").delete().eq("id", text(f, "id"));
  revalidatePath("/painel");
}
