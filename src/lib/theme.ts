// Aparência por loja: modo, cor de destaque e fonte dos títulos.
export type Theme = { mode?: "dark" | "light" | "auto"; accent?: string; font?: "modern" | "classic" | "clean" };

export const PRESETS: { name: string; color: string }[] = [
  { name: "Amarelo", color: "#ffc800" }, { name: "Laranja", color: "#ff7a1a" }, { name: "Vermelho", color: "#e5383b" },
  { name: "Vinho", color: "#a3152a" }, { name: "Rosa", color: "#ec4899" }, { name: "Roxo", color: "#8b5cf6" },
  { name: "Azul", color: "#3b82f6" }, { name: "Verde", color: "#22c55e" },
];
export const FONTS: Record<NonNullable<Theme["font"]>, { label: string; stack: string }> = {
  modern: { label: "Moderna", stack: '"Bricolage Grotesque","Inter",system-ui,sans-serif' },
  classic: { label: "Clássica", stack: 'Georgia,"Times New Roman",serif' },
  clean: { label: "Limpa", stack: '"Inter",system-ui,sans-serif' },
};
export const HEX = /^#[0-9a-f]{6}$/i;

export function readTheme(raw: unknown): Theme {
  const t = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    mode: t.mode === "dark" || t.mode === "light" || t.mode === "auto" ? t.mode : "auto",
    accent: typeof t.accent === "string" && HEX.test(t.accent) ? t.accent.toLowerCase() : undefined,
    font: t.font === "classic" || t.font === "clean" || t.font === "modern" ? t.font : "modern",
  };
}
/** Preto ou branco, o que ler melhor em cima da cor de destaque. */
export function onColor(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#161100" : "#ffffff";
}
const DARK = "--bg:#050505;--surface:#0e0e0e;--fg:#ffffff;--muted:#a4a4a4;--line:#262626;--ok:#3ddc84;color-scheme:dark";
const LIGHT = "--bg:#f5f5f2;--surface:#ffffff;--fg:#141414;--muted:#6a6a66;--line:#e2e2dc;--ok:#1f8a4c;color-scheme:light";

/** Variáveis CSS da loja (valores validados: só cores hex e fontes da lista). */
export function themeVars(t: Theme): string {
  const parts: string[] = [];
  if (t.mode === "dark") parts.push(DARK);
  if (t.mode === "light") parts.push(LIGHT);
  if (t.accent) parts.push(`--accent:${t.accent};--accent-fg:${onColor(t.accent)};--accent-soft:color-mix(in srgb,${t.accent} 18%,var(--bg))`);
  if (t.font && t.font !== "modern") parts.push(`--font-display:${FONTS[t.font].stack}`);
  return parts.join(";");
}
/** CSS para a página pública: seletor reforçado para vencer o modo claro/escuro automático. */
export function themeCss(t: Theme): string {
  const v = themeVars(t);
  return v ? `:root:root:root{${v}}` : "";
}
