"use client";
import { MatrixList, MatrixRain } from "@/components/matrix";
import { Wordmark } from "@/components/wordmark";
import { useActionState, useState } from "react";
import { entrar, esqueciSenha } from "./actions";

const perks = ["Cardápio com seu link e sua marca", "Pedidos direto no seu WhatsApp", "Produtos, fotos e preços em um painel simples", "Funciona no celular e no computador"];

const features = [
  { t: "Link e domínio próprios", d: "Seu cardápio em nome.getspoor.tech ou no seu próprio domínio, com HTTPS." },
  { t: "Pedidos no WhatsApp", d: "O cliente monta o pedido e ele chega pronto na sua conversa, com nome e contato salvos." },
  { t: "Painel de pedidos", d: "Acompanhe cada pedido por etapa: pendente, em preparo, a caminho e finalizado." },
  { t: "Entrega sob controle", d: "Taxa única ou por bairro, pedido mínimo, retirada no local e horário de funcionamento." },
  { t: "Cupons e clientes", d: "Crie cupons de desconto e veja quem compra, quanto gasta e quando voltou." },
  { t: "Relatórios de vendas", d: "Vendas por dia, ticket médio e quantidade de pedidos em 7, 30 ou 90 dias." },
  { t: "Cardápio do seu jeito", d: "Escolha layout, cores, fontes e o botão de adicionar. Cada loja com a sua cara." },
  { t: "Painel no celular", d: "Veja pedidos e edite o cardápio de qualquer lugar, sem instalar aplicativo." },
  { t: "Ligue e desligue produtos", d: "Acabou um item? Um toque tira ele do cardápio, sem apagar nada." },
];
const steps = [["1", "Crie sua conta", "Leva um minuto."], ["2", "Monte o cardápio", "Categorias, produtos, fotos e preços."], ["3", "Divulgue o link", "Receba os pedidos no WhatsApp."]];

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
        <div className="auth-main">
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
        <section className="auth-info" aria-label="Como funciona">
          <h2>Tudo para vender pelo link</h2>
          <ol className="auth-steps">{steps.map(([n, t, d]) => <li key={n}><b>{n}</b><span><strong>{t}</strong><small>{d}</small></span></li>)}</ol>
          <div className="auth-features">{features.map((f) => <article key={f.t}><h3>{f.t}</h3><p>{f.d}</p></article>)}</div>
          <p className="auth-foot">Para negócios que vendem pelo WhatsApp: lanchonetes, restaurantes, doceiras, barbearias, lojas e muito mais.</p>
        </section>
      </div>
    </main>
  );
}
