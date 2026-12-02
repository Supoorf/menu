"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Wordmark } from "@/components/wordmark";
import { novaSenha } from "./actions";

export default function Redefinir() {
  const [state, action, pending] = useActionState(novaSenha, null);
  return (
    <main className="auth app-theme">
      <div className="auth-wrap">
        <Wordmark />
      <section className="auth-form">
        <form action={action} className="auth-card" noValidate>
          <p className="auth-label">Nova senha</p>
          <p className="auth-sub">Escolha uma senha nova para a sua conta.</p>
          <div className="field"><label htmlFor="p1">Nova senha</label><input id="p1" name="password" type="password" autoComplete="new-password" minLength={6} required /></div>
          <div className="field"><label htmlFor="p2">Repita a senha</label><input id="p2" name="confirm" type="password" autoComplete="new-password" minLength={6} required /></div>
          {state?.error && <p className="err" role="alert">{state.error}</p>}
          <button className="btn auth-submit" disabled={pending}>{pending ? "Salvando…" : "Salvar senha"}</button>
          <p className="auth-switch"><Link href="/entrar">Voltar para entrar</Link></p>
        </form>
      </section>
      </div>
    </main>
  );
}
