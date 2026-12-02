"use server";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";

export type AuthState = { error?: string; notice?: string } | null;

export async function entrar(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const mode = String(form.get("mode") ?? "login");
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Digite um e-mail válido." };
  if (password.length < 6) return { error: "A senha precisa ter pelo menos 6 caracteres." };
  const sb = await supabase();
  if (mode === "signup") {
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) return { error: error.message.toLowerCase().includes("already") ? "Esse e-mail já tem conta. Entre com a sua senha." : "Não foi possível criar a conta. Tente de novo." };
    // Com confirmação de e-mail ligada não há sessão ainda: avisa em vez de redirecionar.
    if (!data.session) return { notice: "Conta criada. Enviamos um e-mail de confirmação: abra o link e depois entre aqui." };
  } else {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message.toLowerCase().includes("confirm") ? "Confirme seu e-mail antes de entrar." : "E-mail ou senha incorretos." };
  }
  redirect("/painel");
}

export async function sair() {
  await (await supabase()).auth.signOut();
  redirect("/entrar");
}
