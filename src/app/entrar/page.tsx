"use client";
import { MatrixList, MatrixRain } from "@/components/matrix";
import { Wordmark } from "@/components/wordmark";
import { useActionState, useState } from "react";
import { entrar, esqueciSenha } from "./actions";

const perks = ["Cardápio com seu link e sua marca", "Pedidos direto no seu WhatsApp", "Produtos, fotos e preços em um painel simples", "Funciona no celular e no computador"];

export default function Entrar() {
  const [state, action, pending] = useActionState(entrar, null);
  const [fstate, faction, fpending] = useActionState(esqueciSenha, null);
  const [forgot, setForgot] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [show, setShow] = useState(false);
  const signup = mode === "signup";

  return (
    <main className="auth app-theme">
      <MatrixRain />
      <div className="auth-wrap">
        <Wordmark tagline="Cardápio digital" />
        <section className="auth-form">
          {forgot ? (
            <form action={faction} className="auth-card" noValidate>
              <p className="auth-label">Recuperar senha</p>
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
              <p className="auth-sub">{signup ? "Leva um minuto. Depois é só montar o cardápio." : "Entre para editar seu cardápio e acompanhar os pedidos."}</p>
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
              {!signup && <p className="auth-switch"><button type="button" onClick={() => setForgot(true)}>Esqueci minha senha</button></p>}
            </form>
          )}
        </section>
        <MatrixList items={perks} />
      </div>
    </main>
  );
}
