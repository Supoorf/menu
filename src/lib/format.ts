export const money = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v));
export const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
export const dateTime = (iso: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(iso));
export const phoneFmt = (p: string) => (p.length >= 11 ? `(${p.slice(-11, -9)}) ${p.slice(-9, -4)}-${p.slice(-4)}` : p);
export const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

/** Loja aberta agora? Sem horários cadastrados = sempre aberta. Fuso de Brasília. */
export function isOpenNow(hours: Record<string, { open: string; close: string } | null>, now = new Date()): boolean {
  if (!hours || !Object.keys(hours).length) return true;
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.find((p) => p.type === "weekday")!.value);
  const hh = Number(parts.find((p) => p.type === "hour")!.value) % 24;
  const mm = Number(parts.find((p) => p.type === "minute")!.value);
  const cur = hh * 60 + mm;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const today = hours[String(wd)];
  const yesterday = hours[String((wd + 6) % 7)];
  if (today && toMin(today.close) > toMin(today.open) && cur >= toMin(today.open) && cur < toMin(today.close)) return true;
  if (today && toMin(today.close) <= toMin(today.open) && cur >= toMin(today.open)) return true; // vira a meia-noite
  if (yesterday && toMin(yesterday.close) <= toMin(yesterday.open) && cur < toMin(yesterday.close)) return true;
  return false;
}
