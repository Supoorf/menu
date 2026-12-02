"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { entrar, esqueciSenha } from "./actions";

const perks = ["Cardápio com seu link e sua marca", "Pedidos direto no seu WhatsApp", "Produtos, fotos e preços em um painel simples"];

export default function Entrar() {
  const [state, action, pending] = useActionState(entrar, null);
  const [fstate, faction, fpending] = useActionState(esqueciSenha, null);
  const [forgot, setForgot] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [show, setShow] = useState(false);
  const signup = mode === "signup";

  return (
    <main className="auth">
      <section className="auth-brand" aria-hidden="false">
        <Link href="/" className="auth-logo">Cardápio<span>.</span></Link>
        <h1>Seu cardápio digital no ar em minutos.</h1>
        <ul>{perks.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>

      <section className="auth-form">
        {forgot ? (
          <form action={faction} className="auth-card" noValidate>
            <h2>Recuperar senha</h2>
            <p className="auth-sub">Digite o e-mail da sua conta e enviaremos um link para criar uma nova senha.</p>
            <div className="field"><label htmlFor="femail">E-mail</label><input id="femail" name="email" type="email" inputMode="email" autoComplete="email" required /></div>
            {fstate?.error && <p className="err" role="alert">{fstate.error}</p>}
            {fstate?.notice && <p className="ok" role="status">{fstate.notice}</p>}
            <button className="btn auth-submit" disabled={fpending}>{fpending ? "Enviando…" : "Enviar link"}</button>
            <p className="auth-switch"><button type="button" onClick={() => setForgot(false)}>Voltar para entrar</button></p>
          </form>
        ) : (
        <form action={action} className="auth-card" noValidate>
          <div className="auth-tabs" role="tablist" aria-label="Acesso">
            <button type="button" role="tab" aria-selected={!signup} onClick={() => setMode("login")}>Entrar</button>
            <button type="button" role="tab" aria-selected={signup} onClick={() => setMode("signup")}>Criar conta</button>
          </div>
          <h2>{signup ? "Crie sua conta" : "Bem-vindo de volta"}</h2>
          <p className="auth-sub">{signup ? "Leva um minuto. Depois é só montar o cardápio." : "Entre para editar seu cardápio e seus produtos."}</p>

          <input type="hidden" name="mode" value={mode} />
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="voce@exemplo.com" required />
          </div>
          <div className="field">
            <label htmlFor="password">Senha</label>
            <div className="pw">
              <input id="password" name="password" type={show ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={6} placeholder="Mínimo de 6 caracteres" required />
              <button type="button" className="pw-toggle" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? "Ocultar senha" : "Mostrar senha"}>{show ? "Ocultar" : "Mostrar"}</button>
            </div>
          </div>

          {state?.error && <p className="err" role="alert">{state.error}</p>}
          {state?.notice && <p className="ok" role="status">{state.notice}</p>}

          <button className="btn auth-submit" disabled={pending}>{pending ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}</button>
          <p className="auth-switch">
            {signup ? "Já tem conta?" : "Ainda não tem conta?"}{" "}
            <button type="button" onClick={() => setMode(signup ? "login" : "signup")}>{signup ? "Entrar" : "Criar agora"}</button>
          </p>
          {!signup && <p className="auth-switch"><button type="button" onClick={() => setForgot(true)}>Esqueci minha senha</button></p>}
        </form>
        )}
      </section>
    </main>
  );
}
