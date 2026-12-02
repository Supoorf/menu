"use client";
import { useState } from "react";
import { AForm } from "../form";
import { saveExpense } from "../actions";

const CATS = ["Servidor", "Domínio", "E-mail e mensagens", "Pagamentos e taxas", "Marketing", "Ferramentas", "Impostos", "Pessoal", "Outros"];

export function ExpenseForm({ month }: { month: string }) {
  const [kind, setKind] = useState<"recorrente" | "parcelado" | "unico">("recorrente");
  const today = new Date().toISOString().slice(0, 10);
  return (
    <AForm action={saveExpense} submit="Adicionar gasto" reset>
      <div className="seg" role="group" aria-label="Tipo de gasto" style={{ marginBottom: 12 }}>
        {([["recorrente", "Fixo mensal"], ["parcelado", "Parcelado"], ["unico", "Avulso"]] as const).map(([k, l]) => (
          <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>
        ))}
      </div>
      <input type="hidden" name="kind" value={kind} />
      <div className="grid2">
        <div className="field"><label htmlFor="gn">Descrição<input id="gn" name="name" maxLength={80} required placeholder="Ex.: Servidor VPS" /></label></div>
        <div className="field"><label htmlFor="gv">{kind === "parcelado" ? "Valor da parcela (R$)" : "Valor (R$)"}<input id="gv" name="amount" inputMode="decimal" required /></label></div>
        <div className="field"><label htmlFor="gc">Categoria<input id="gc" name="category" list="gcats" maxLength={40} placeholder="Escolha ou digite" /></label>
          <datalist id="gcats">{CATS.map((c) => <option key={c} value={c} />)}</datalist></div>
        {kind === "unico" ? (
          <div className="field"><label htmlFor="gd">Data<input id="gd" name="date" type="date" defaultValue={today} required /></label></div>
        ) : (
          <>
            <div className="field"><label htmlFor="gdd">Dia do vencimento<input id="gdd" name="due_day" type="number" min={1} max={31} defaultValue={10} required /></label></div>
            <div className="field"><label htmlFor="gm">{kind === "parcelado" ? "Primeira parcela em" : "Começa em"}<input id="gm" name="month" type="month" defaultValue={month} required /></label></div>
          </>
        )}
        {kind === "parcelado" && <div className="field"><label htmlFor="gp">Número de parcelas<input id="gp" name="installments" type="number" min={2} max={120} defaultValue={3} required /></label></div>}
        <div className="field"><label htmlFor="go">Observação (opcional)<input id="go" name="note" maxLength={200} /></label></div>
      </div>
    </AForm>
  );
}
