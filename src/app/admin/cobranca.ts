export const DEFAULT_MSG = "Olá! Passando para lembrar do plano da loja {loja} ({valor} por mês), com vencimento em {vencimento}. Posso te enviar os dados para pagamento?";

/** Troca {loja}, {valor} e {vencimento} no texto da cobrança. */
export function renderMsg(tpl: string, v: { loja: string; valor: number; vencimento: string | null }) {
  const money = v.valor > 0 ? v.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "valor combinado";
  const date = v.vencimento ? new Date(`${v.vencimento}T12:00:00-03:00`).toLocaleDateString("pt-BR") : "sem data definida";
  return (tpl.trim() || DEFAULT_MSG).replaceAll("{loja}", v.loja).replaceAll("{valor}", money).replaceAll("{vencimento}", date);
}

export function waLink(whatsapp: string | null | undefined, text: string) {
  const num = (whatsapp ?? "").replace(/\D/g, "");
  return num ? `https://wa.me/${num}?text=${encodeURIComponent(text)}` : null;
}
