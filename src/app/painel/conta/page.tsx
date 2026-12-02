import { requireStore } from "@/lib/store";
import { ActionForm } from "../action-form";
import { changePassword, reportToAdmin } from "../actions";
import { payPlan } from "../pagar";
import { money } from "@/lib/format";

export default async function Conta({ searchParams }: { searchParams: Promise<{ pago?: string }> }) {
  const sp = await searchParams;
  const { user, sb, store } = await requireStore();
  const { data: chk } = store ? await sb.rpc("my_checkout") : { data: null };
  const plan = ((chk ?? []) as { plan: string; price: number; paid_until: string | null }[])[0];
  const due = plan?.paid_until ? new Date(`${plan.paid_until}T12:00:00-03:00`).toLocaleDateString("pt-BR") : null;
  return (
    <>
      <h1>Conta e suporte</h1>
      {plan && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 style={{ marginTop: 0 }}>Meu plano</h2>
          {sp.pago && <p className="ok" role="status">Recebemos o seu retorno do pagamento. Assim que o Mercado Pago confirmar, o vencimento atualiza sozinho.</p>}
          <p className="muted">Plano {plan.plan}{Number(plan.price) > 0 ? ` · ${money(Number(plan.price))} por mês` : ""} · {due ? `pago até ${due}` : "sem vencimento"}</p>
          {Number(plan.price) > 0 && process.env.MP_ACCESS_TOKEN && (
            <ActionForm action={payPlan} submit="Pagar 1 mês com Pix ou cartão">
              <p className="muted" style={{ margin: 0 }}>Você paga no Mercado Pago e o vencimento é atualizado automaticamente.</p>
            </ActionForm>
          )}
          {!process.env.MP_ACCESS_TOKEN && <p className="muted" style={{ marginBottom: 0 }}>Para pagar ou renovar, fale com o suporte pelo formulário abaixo.</p>}
        </section>
      )}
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
