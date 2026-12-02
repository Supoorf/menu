"use client";
import { useEffect, useState } from "react";
import { CORNERS, DEFAULT_PANEL, FONT_GROUPS, FONTS, HEADERS, LAYOUTS, type Corners, type FontKey, type HeaderStyle, type Layout, PRESETS, onColor, panelVars, themeVars, type Theme } from "@/lib/theme";
import { ActionForm } from "../action-form";
import { saveTheme } from "../actions";

const MODELS: { name: string; emoji: string; t: { mode: "dark" | "light" | "auto"; accent: string; font: FontKey; layout: Layout; header: HeaderStyle; corners: Corners } }[] = [
  { name: "Lanchonete", emoji: "🍔", t: { mode: "dark", accent: "#ffc800", font: "bebas", layout: "grid", header: "left", corners: "soft" } },
  { name: "Pizzaria", emoji: "🍕", t: { mode: "dark", accent: "#e5383b", font: "abril", layout: "list", header: "left", corners: "soft" } },
  { name: "Restaurante", emoji: "🍽️", t: { mode: "light", accent: "#a3152a", font: "playfair", layout: "list", header: "left", corners: "soft" } },
  { name: "Doceria e café", emoji: "🧁", t: { mode: "light", accent: "#ec4899", font: "pacifico", layout: "grid", header: "center", corners: "round" } },
  { name: "Açaí e saudável", emoji: "🥗", t: { mode: "light", accent: "#22c55e", font: "nunito", layout: "grid", header: "center", corners: "round" } },
  { name: "Barbearia", emoji: "💈", t: { mode: "dark", accent: "#c9a227", font: "oswald", layout: "compact", header: "left", corners: "square" } },
  { name: "Roupas e moda", emoji: "👕", t: { mode: "light", accent: "#111111", font: "cormorant", layout: "large", header: "center", corners: "square" } },
  { name: "Mercado e geral", emoji: "🛒", t: { mode: "auto", accent: "#3b82f6", font: "modern", layout: "list", header: "left", corners: "soft" } },
];

export function ThemeForm({ initial, name }: { initial: Theme; name: string }) {
  const [mode, setMode] = useState(initial.mode ?? "auto");
  const [accent, setAccent] = useState(initial.accent ?? PRESETS[0].color);
  const [font, setFont] = useState(initial.font ?? "modern");
  const [layout, setLayout] = useState<Layout>(initial.layout ?? "list");
  const [header, setHeader] = useState<HeaderStyle>(initial.header ?? "left");
  const [corners, setCorners] = useState<Corners>(initial.corners ?? "soft");
  const [panel, setPanel] = useState(initial.panel ?? DEFAULT_PANEL);
  const [model, setModel] = useState<string | null>(null);
  const apply = (m: (typeof MODELS)[number]) => { const t = m.t; setModel(m.name); setMode(t.mode); setAccent(t.accent); setFont(t.font); setLayout(t.layout); setHeader(t.header); setCorners(t.corners); };
  // Prévia ao vivo: aplica a cor do painel na tela enquanto o lojista escolhe.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".app-theme");
    if (el) for (const [k, v] of Object.entries(panelVars(panel))) el.style.setProperty(k, v);
  }, [panel]);
  // O modo automático no preview usa o escuro; na loja segue o aparelho do cliente.
  const vars = themeVars({ mode: mode === "auto" ? "dark" : mode, accent, font });
  return (
    <ActionForm action={saveTheme} submit="Salvar aparência">
      <input type="hidden" name="mode" value={mode} /><input type="hidden" name="accent" value={accent} /><input type="hidden" name="font" value={font} /><input type="hidden" name="panel" value={panel} /><input type="hidden" name="layout" value={layout} /><input type="hidden" name="header" value={header} /><input type="hidden" name="corners" value={corners} />
      <div className="field"><label>Escolha um modelo</label>
        <p className="muted" style={{ margin: "0 0 8px", fontSize: 13 }}>Toque no tipo do seu negócio. Já ajustamos cores, fonte e layout. Depois dá para mudar o que quiser.</p>
        <div className="model-pick">{MODELS.map((m) => <button type="button" key={m.name} aria-pressed={model === m.name} onClick={() => apply(m)}><span aria-hidden="true">{m.emoji}</span>{m.name}</button>)}</div></div>
      <div className="preview"><PreviewBox vars={vars} name={name} accent={accent} layout={layout} header={header} corners={corners} /></div>
      <details className="adv"><summary>Personalizar (opcional)</summary>
      <div className="field"><label>Modo</label>
        <div className="seg">{([["dark", "Escuro"], ["light", "Claro"], ["auto", "Automático"]] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={mode === v} onClick={() => setMode(v)}>{l}</button>)}</div></div>
      <div className="field"><label>Layout dos produtos</label>
        <div className="layout-pick">{(Object.keys(LAYOUTS) as Layout[]).map((k) => (
          <button type="button" key={k} aria-pressed={layout === k} onClick={() => setLayout(k)}><LayoutIcon kind={k} /><b>{LAYOUTS[k].label}</b><small>{LAYOUTS[k].hint}</small></button>
        ))}</div></div>
      <div className="field"><label>Cabeçalho da loja</label>
        <div className="seg">{(Object.keys(HEADERS) as HeaderStyle[]).map((k) => <button type="button" key={k} aria-pressed={header === k} onClick={() => setHeader(k)}>{HEADERS[k]}</button>)}</div></div>
      <div className="field"><label>Cantos</label>
        <div className="seg">{(Object.keys(CORNERS) as Corners[]).map((k) => <button type="button" key={k} aria-pressed={corners === k} onClick={() => setCorners(k)}>{CORNERS[k]}</button>)}</div></div>
      <div className="field"><label>Cor de destaque</label>
        <div className="swatches">
          {PRESETS.map((p) => <button type="button" key={p.color} className="swatch" style={{ background: p.color }} aria-label={p.name} aria-pressed={accent === p.color} title={p.name} onClick={() => setAccent(p.color)} />)}
          <label className="swatch custom" title="Outra cor"><input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} aria-label="Escolher outra cor" /></label>
        </div></div>
      <div className="field"><label>Fonte dos títulos</label>
        {FONT_GROUPS.map((g) => (
          <div key={g.title} style={{ marginBottom: 10 }}>
            <p className="muted" style={{ margin: "0 0 6px", fontSize: 12 }}><b>{g.title}</b> · {g.hint}</p>
            <div className="seg">{g.keys.map((k) => <button type="button" key={k} aria-pressed={font === k} style={{ fontFamily: FONTS[k].stack, fontSize: 17 }} onClick={() => setFont(k)}>{FONTS[k].label}</button>)}</div>
          </div>
        ))}
      </div>
      <div className="field"><label>Cor do painel (só você vê)</label>
        <div className="swatches">
          {PRESETS.concat([{ name: "Vinho", color: DEFAULT_PANEL }]).filter((p, i, a) => a.findIndex((x) => x.color === p.color) === i).map((p) => <button type="button" key={p.color} className="swatch" style={{ background: p.color }} aria-label={p.name} aria-pressed={panel === p.color} title={p.name} onClick={() => setPanel(p.color)} />)}
          <label className="swatch custom" title="Outra cor"><input type="color" value={panel} onChange={(e) => setPanel(e.target.value)} aria-label="Escolher outra cor do painel" /></label>
        </div></div>
      </details>
    </ActionForm>
  );
}

function LayoutIcon({ kind }: { kind: Layout }) {
  const r = (x: number, y: number, w: number, h: number, o = 0.9) => <rect x={x} y={y} width={w} height={h} rx="3" fill="currentColor" opacity={o} />;
  return (
    <svg viewBox="0 0 64 44" width="64" height="44" aria-hidden="true">
      {kind === "list" && <>{r(2, 3, 60, 18, 0.25)}{r(44, 3, 18, 18)}{r(6, 8, 26, 3)}{r(6, 14, 18, 3, 0.5)}{r(2, 24, 60, 18, 0.25)}{r(44, 24, 18, 18)}{r(6, 29, 26, 3)}{r(6, 35, 18, 3, 0.5)}</>}
      {kind === "grid" && <>{r(2, 2, 29, 40, 0.25)}{r(2, 2, 29, 20)}{r(5, 27, 20, 3)}{r(5, 33, 14, 3, 0.5)}{r(33, 2, 29, 40, 0.25)}{r(33, 2, 29, 20)}{r(36, 27, 20, 3)}{r(36, 33, 14, 3, 0.5)}</>}
      {kind === "large" && <>{r(2, 2, 60, 40, 0.25)}{r(2, 2, 60, 26)}{r(6, 32, 30, 3)}{r(6, 37, 18, 3, 0.5)}</>}
      {kind === "compact" && <>{r(2, 3, 60, 10, 0.25)}{r(6, 6, 30, 3)}{r(50, 6, 10, 3, 0.7)}{r(2, 17, 60, 10, 0.25)}{r(6, 20, 26, 3)}{r(50, 20, 10, 3, 0.7)}{r(2, 31, 60, 10, 0.25)}{r(6, 34, 34, 3)}{r(50, 34, 10, 3, 0.7)}</>}
    </svg>
  );
}

function PreviewBox({ vars, name, accent, layout, header, corners }: { vars: string; name: string; accent: string; layout: Layout; header: HeaderStyle; corners: Corners }) {
  const style: Record<string, string> = {};
  for (const part of vars.split(";")) { const i = part.indexOf(":"); if (i > 0) style[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  const items = [{ n: "Produto de exemplo", d: "Descrição curta do item", p: "R$ 29,90" }, { n: "Outro item", d: "Mais um exemplo", p: "R$ 18,00" }];
  return (
    <div className="store pv" data-layout={layout} data-header={header} data-corners={corners} style={{ ...style, background: "var(--bg)", color: "var(--fg)", border: "1px solid var(--line)", borderRadius: 14, padding: 16 } as React.CSSProperties}>
      <div className="pv-head"><div className="pv-logo">{name.slice(0, 2).toUpperCase()}</div><div><div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>{name}</div><div style={{ color: "var(--muted)", fontSize: 13 }}>Aberto · Entrega 30–60 min</div></div></div>
      <div className="list" style={{ marginTop: 14 }}>
        {items.map((it) => (
          <div className="item" key={it.n}>
            <div className="info"><h3>{it.n}</h3><p>{it.d}</p><span className="price">{it.p}</span></div>
            <div className="thumb">{it.n.slice(0, 2).toUpperCase()}</div>
            <span className="add" style={{ background: accent, color: onColor(accent) }}>+</span>
          </div>
        ))}
      </div>
      <div style={{ background: accent, color: onColor(accent), borderRadius: "var(--r, 14px)", padding: "12px 14px", marginTop: 14, textAlign: "center", fontWeight: 700 }}>Ver pedido</div>
    </div>
  );
}
