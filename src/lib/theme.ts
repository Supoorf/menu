// Aparência por loja: modo, cor de destaque e fonte dos títulos.
export type Theme = { mode?: "dark" | "light" | "auto"; accent?: string; font?: FontKey; panel?: string; panelBg?: PanelBg; addStyle?: "circle" | "square"; addColor?: string; layout?: Layout; header?: HeaderStyle; corners?: Corners };
export type Layout = "list" | "grid" | "large" | "compact";
export type HeaderStyle = "left" | "center";
export type Corners = "soft" | "square" | "round";
export const LAYOUTS: Record<Layout, { label: string; hint: string }> = {
  list: { label: "Lista", hint: "foto ao lado, a mais clássica" },
  grid: { label: "Grade", hint: "duas colunas com foto em cima" },
  large: { label: "Vitrine", hint: "foto grande, um produto por vez" },
  compact: { label: "Compacto", hint: "sem fotos, ideal para serviços" },
};
export const HEADERS: Record<HeaderStyle, string> = { left: "Alinhado à esquerda", center: "Centralizado" };
export const CORNERS: Record<Corners, string> = { square: "Retos", soft: "Suaves", round: "Bem redondos" };

export const PRESETS: { name: string; color: string }[] = [
  { name: "Amarelo", color: "#ffc800" }, { name: "Laranja", color: "#ff7a1a" }, { name: "Vermelho", color: "#e5383b" },
  { name: "Vinho", color: "#a3152a" }, { name: "Rosa", color: "#ec4899" }, { name: "Roxo", color: "#8b5cf6" },
  { name: "Azul", color: "#3b82f6" }, { name: "Verde", color: "#22c55e" },
];
export type FontKey =
  | "modern" | "clean" | "montserrat" | "poppins" | "raleway" | "outfit" | "rubik" | "nunito"
  | "oswald" | "bebas" | "archivo" | "barlow"
  | "classic" | "playfair" | "dmserif" | "cormorant" | "merriweather" | "abril"
  | "lobster" | "pacifico";
type Font = { label: string; stack: string; google?: string };
/** google: parâmetro "family" do Google Fonts (vazio = já carregada ou do sistema). */
export const FONTS: Record<FontKey, Font> = {
  modern: { label: "Moderna", stack: '"Bricolage Grotesque","Inter",system-ui,sans-serif' },
  clean: { label: "Limpa", stack: '"Inter",system-ui,sans-serif' },
  montserrat: { label: "Urbana", stack: '"Montserrat",system-ui,sans-serif', google: "Montserrat:wght@600;700" },
  poppins: { label: "Geométrica", stack: '"Poppins",system-ui,sans-serif', google: "Poppins:wght@600;700" },
  raleway: { label: "Sofisticada", stack: '"Raleway",system-ui,sans-serif', google: "Raleway:wght@600;700" },
  outfit: { label: "Minimalista", stack: '"Outfit",system-ui,sans-serif', google: "Outfit:wght@600;700" },
  rubik: { label: "Amigável", stack: '"Rubik",system-ui,sans-serif', google: "Rubik:wght@500;700" },
  nunito: { label: "Suave", stack: '"Nunito",system-ui,sans-serif', google: "Nunito:wght@700;800" },
  oswald: { label: "Condensada", stack: '"Oswald","Arial Narrow",sans-serif', google: "Oswald:wght@500;700" },
  bebas: { label: "Impacto", stack: '"Bebas Neue",Impact,sans-serif', google: "Bebas+Neue" },
  archivo: { label: "Forte", stack: '"Archivo Black",Impact,sans-serif', google: "Archivo+Black" },
  barlow: { label: "Compacta", stack: '"Barlow Condensed","Arial Narrow",sans-serif', google: "Barlow+Condensed:wght@600;700" },
  classic: { label: "Clássica", stack: 'Georgia,"Times New Roman",serif' },
  playfair: { label: "Elegante", stack: '"Playfair Display",Georgia,serif', google: "Playfair+Display:wght@600;700" },
  dmserif: { label: "Editorial", stack: '"DM Serif Display",Georgia,serif', google: "DM+Serif+Display" },
  cormorant: { label: "Luxo", stack: '"Cormorant Garamond",Georgia,serif', google: "Cormorant+Garamond:wght@600;700" },
  merriweather: { label: "Tradicional", stack: '"Merriweather",Georgia,serif', google: "Merriweather:wght@700" },
  abril: { label: "Chamativa", stack: '"Abril Fatface",Georgia,serif', google: "Abril+Fatface" },
  lobster: { label: "Divertida", stack: '"Lobster",cursive', google: "Lobster" },
  pacifico: { label: "Manuscrita", stack: '"Pacifico",cursive', google: "Pacifico" },
};
/** Grupos mostrados no painel, do mais usado em lojas e empresas ao mais temático. */
export const FONT_GROUPS: { title: string; hint: string; keys: FontKey[] }[] = [
  { title: "Modernas", hint: "as mais usadas por marcas e lojas", keys: ["modern", "montserrat", "poppins", "clean", "raleway", "outfit", "rubik", "nunito"] },
  { title: "Fortes", hint: "lanchonete, hamburgueria, barbearia", keys: ["oswald", "bebas", "archivo", "barlow"] },
  { title: "Elegantes", hint: "restaurante, confeitaria, moda", keys: ["playfair", "dmserif", "cormorant", "classic", "merriweather", "abril"] },
  { title: "Divertidas", hint: "sorveteria, doces, pet shop", keys: ["lobster", "pacifico"] },
];
export const FONT_KEYS = Object.keys(FONTS) as FontKey[];
/** Endereço do Google Fonts para as fontes pedidas (ou null se nenhuma precisa de download). */
export function fontsHref(keys: FontKey[]): string | null {
  const fam = keys.map((k) => FONTS[k].google).filter(Boolean);
  return fam.length ? `https://fonts.googleapis.com/css2?${fam.map((f) => `family=${f}`).join("&")}&display=swap` : null;
}
export const HEX = /^#[0-9a-f]{6}$/i;

export function readTheme(raw: unknown): Theme {
  const t = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    mode: t.mode === "dark" || t.mode === "light" || t.mode === "auto" ? t.mode : "auto",
    accent: typeof t.accent === "string" && HEX.test(t.accent) ? t.accent.toLowerCase() : undefined,
    layout: typeof t.layout === "string" && t.layout in LAYOUTS ? (t.layout as Layout) : "list",
    header: t.header === "center" ? "center" : "left",
    corners: t.corners === "square" || t.corners === "round" ? t.corners : "soft",
    addStyle: t.addStyle === "square" ? "square" : "circle",
    addColor: typeof t.addColor === "string" && HEX.test(t.addColor) ? t.addColor.toLowerCase() : undefined,
    panelBg: t.panelBg === "graphite" || t.panelBg === "night" ? t.panelBg : "black",
    panel: typeof t.panel === "string" && HEX.test(t.panel) ? t.panel.toLowerCase() : undefined,
    font: typeof t.font === "string" && t.font in FONTS ? (t.font as FontKey) : "modern",
  };
}
/** Preto ou branco, o que ler melhor em cima da cor de destaque. */
export function onColor(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  // 0,179 é o ponto em que preto e branco têm o mesmo contraste.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#111111" : "#ffffff";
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

export type PanelBg = "black" | "graphite" | "night";
export const PANEL_BGS: Record<PanelBg, { label: string; bg: string; surface: string; line: string }> = {
  black: { label: "Preto", bg: "#000000", surface: "#121012", line: "#2a2a2c" },
  graphite: { label: "Grafite", bg: "#131417", surface: "#1d1f24", line: "#2e3138" },
  night: { label: "Azul-noite", bg: "#0a0f1e", surface: "#121a2f", line: "#25304d" },
};
/** Cores escolhidas a dedo para o painel (nada de rosado). */
export const PANEL_COLORS: { name: string; color: string }[] = [
  { name: "Vermelho", color: "#e11d2e" }, { name: "Laranja", color: "#f97316" }, { name: "Âmbar", color: "#f5a524" },
  { name: "Esmeralda", color: "#10b981" }, { name: "Ciano", color: "#06b6d4" }, { name: "Azul", color: "#3b82f6" },
  { name: "Violeta", color: "#8b5cf6" }, { name: "Branco gelo", color: "#e8eaed" },
];
export const DEFAULT_PANEL = "#e11d2e";
/** Variáveis do painel do lojista a partir da cor escolhida (cor de ação, texto de destaque legível no preto e fundo suave). */
export function panelVars(color?: string, bgKey?: string): Record<string, string> {
  const b = PANEL_BGS[(bgKey as PanelBg) in PANEL_BGS ? (bgKey as PanelBg) : "black"];
  const c = color && HEX.test(color) ? color : DEFAULT_PANEL;
  return { "--bg": b.bg, "--surface": b.surface, "--line": b.line, "--accent": c, "--accent-fg": onColor(c), "--accent-soft": `color-mix(in srgb, ${c} 20%, #000)`, "--link": `color-mix(in srgb, ${c} 55%, #fff)` };
}

/** Estilo inline do botão de adicionar (+): cor própria opcional. */
export function addVars(t: Theme): Record<string, string> {
  return t.addColor ? { "--add-bg": t.addColor, "--add-fg": onColor(t.addColor) } : {};
}
