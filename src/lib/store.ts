import { redirect } from "next/navigation";
import { supabase } from "./supabase";
import type { Store } from "./types";

/** Usuário logado + a loja dele. Sem loja, manda para as configurações para criar. */
export async function requireStore(allowMissing = false) {
  const sb = await supabase();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/entrar");
  let { data: store } = await sb.from("stores").select("*").eq("owner_id", data.user.id).maybeSingle<Store>();
  if (!store) {
    // Cliente convidado pelo administrador: a loja é criada no primeiro acesso.
    const { data: claimed } = await sb.rpc("claim_invite");
    if (claimed) ({ data: store } = await sb.from("stores").select("*").eq("owner_id", data.user.id).maybeSingle<Store>());
  }
  if (!store && !allowMissing) {
    const { data: admin } = await sb.rpc("is_admin");
    redirect(admin ? "/admin" : "/painel/configuracoes");
  }
  return { sb, user: data.user, store: store as Store };
}
