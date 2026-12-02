"use server";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";

export async function entrar(_: { error?: string } | null, form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const mode = String(form.get("mode") ?? "login");
  if (!email || password.length < 6) return { error: "Informe o e-mail e uma senha de pelo menos 6 caracteres." };
  const sb = await supabase();
  const { error } = mode === "signup" ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password });
  if (error) return { error: mode === "signup" ? "Não foi possível criar a conta. Verifique o e-mail." : "E-mail ou senha incorretos." };
  redirect("/painel");
}

export async function sair() {
  await (await supabase()).auth.signOut();
  redirect("/entrar");
}
