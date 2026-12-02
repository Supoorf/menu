import { requireStore } from "@/lib/store";
import { money } from "@/lib/format";
import type { Coupon } from "@/lib/types";
import { ActionForm } from "../action-form";
import { addCoupon, deleteCoupon, toggleCoupon } from "../actions";

export default async function Cupons() {
  const { sb, store } = await requireStore();
  const { data } = await sb.from("coupons").select("*").eq("store_id", store.id).order("code");
  const coupons = (data ?? []) as Coupon[];
  return (
    <div className="page">
      <h1>Cupons de desconto</h1>
      <section className="card">
        <h2>Novo cupom</h2>
        <ActionForm action={addCoupon} submit="Criar cupom" reset>
          <div className="grid2">
            <div className="field"><label>Código<input name="code" placeholder="BEMVINDO10" required /></label></div>
            <div className="field"><label>Tipo<select name="kind"><option value="percent">Porcentagem (%)</option><option value="fixed">Valor fixo (R$)</option></select></label></div>
            <div className="field"><label>Desconto<input name="value" inputMode="decimal" placeholder="10" required /></label></div>
            <div className="field"><label>Pedido mínimo (R$)<input name="min_order" inputMode="decimal" defaultValue="0" /></label></div>
            <div className="field"><label>Limite de usos (vazio = ilimitado)<input name="max_uses" inputMode="numeric" /></label></div>
          </div>
        </ActionForm>
      </section>
      <section className="card scroll-x">
        <table className="table">
          <thead><tr><th>Código</th><th>Desconto</th><th>Mínimo</th><th>Usos</th><th>Status</th><th /></tr></thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.code}</strong></td>
                <td>{c.kind === "percent" ? `${c.value}%` : money(c.value)}</td>
                <td>{c.min_order > 0 ? money(c.min_order) : "—"}</td>
                <td>{c.used}{c.max_uses ? ` / ${c.max_uses}` : ""}</td>
                <td><span className={`badge ${c.active ? "paid" : "unpaid"}`}>{c.active ? "Ativo" : "Pausado"}</span></td>
                <td><div className="row-btns">
                  <form action={toggleCoupon}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={c.active ? "0" : "1"} /><button className="btn sm ghost">{c.active ? "Pausar" : "Ativar"}</button></form>
                  <form action={deleteCoupon}><input type="hidden" name="id" value={c.id} /><button className="btn sm danger">Excluir</button></form>
                </div></td>
              </tr>
            ))}
            {!coupons.length && <tr><td colSpan={6} className="muted">Nenhum cupom criado.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
