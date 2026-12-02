"use server";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { AuthState } from "../entrar/actions";

export async function novaSenha(_: AuthState, f: FormData): Promise<AuthState> {
  const a = String(f.get("password") ?? ""), b = String(f.get("confirm") ?? "");
  if (a.length < 6) return { error: "A senha precisa ter pelo menos 6 caracteres." };
  if (a !== b) return { error: "As senhas não são iguais." };
  const sb = await supabase();
  const { data } = await sb.auth.getUser();
  if (!data.user) return { error: "O link expirou. Peça um novo em “Esqueci minha senha”." };
  const { error } = await sb.auth.updateUser({ password: a });
  if (error) return { error: "Não foi possível trocar a senha. Tente outra." };
  const { data: admin } = await sb.rpc("is_admin");
  redirect(admin ? "/admin" : "/painel");
}
