"use client";
import { useActionState, useState } from "react";
import { entrar } from "./actions";

export default function Entrar() {
  const [state, action, pending] = useActionState(entrar, null);
  const [mode, setMode] = useState<"login" | "signup">("login");
  return (
    <main className="center">
      <form className="card" action={action}>
        <h1 style={{ fontFamily: "var(--font-display)", marginTop: 0 }}>{mode === "login" ? "Entrar" : "Criar conta"}</h1>
        <input type="hidden" name="mode" value={mode} />
        <div className="field"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
        <div className="field"><label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} required /></div>
        {state?.error && <p className="err">{state.error}</p>}
        <button className="btn" style={{ width: "100%" }} disabled={pending}>{pending ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}</button>
        <p className="note" style={{ textAlign: "center" }}>
          <button type="button" className="btn ghost" style={{ padding: "6px 12px" }} onClick={() => setMode(mode === "login" ? "signup" : "login")}>
            {mode === "login" ? "Ainda não tenho conta" : "Já tenho conta"}
          </button>
        </p>
      </form>
    </main>
  );
}
