import { requireStore } from "@/lib/store";
import { ActionForm } from "../action-form";
import { changePassword, reportToAdmin } from "../actions";

export default async function Conta() {
  const { user } = await requireStore();
  return (
    <>
      <h1>Conta e suporte</h1>
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Alterar senha</h2>
        <p className="muted">Conta: {user.email}</p>
        <ActionForm action={changePassword} submit="Salvar nova senha" reset>
          <div className="field"><label htmlFor="np">Nova senha<input id="np" name="password" type="password" autoComplete="new-password" minLength={6} required /></label></div>
          <div className="field"><label htmlFor="nc">Repita a senha<input id="nc" name="confirm" type="password" autoComplete="new-password" minLength={6} required /></label></div>
        </ActionForm>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Reportar um problema</h2>
        <p className="muted">Algo não está funcionando? Conte o que aconteceu e a equipe recebe o aviso.</p>
        <ActionForm action={reportToAdmin} submit="Enviar" reset>
          <div className="field"><label htmlFor="rm">O que aconteceu?<textarea id="rm" name="message" rows={4} maxLength={600} required /></label></div>
        </ActionForm>
      </section>
    </>
  );
}
