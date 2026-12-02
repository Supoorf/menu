"use client";
import { useState } from "react";
import { addVars, CORNERS, FONT_GROUPS, FONTS, HEADERS, LAYOUTS, type Corners, type HeaderStyle, type Layout, PRESETS, onColor, themeVars, type Theme } from "@/lib/theme";
import { ActionForm } from "../action-form";
import { saveTheme } from "../actions";

export function ThemeForm({ initial, name }: { initial: Theme; name: string }) {
  const [mode, setMode] = useState(initial.mode ?? "auto");
  const [accent, setAccent] = useState(initial.accent ?? PRESETS[0].color);
  const [font, setFont] = useState(initial.font ?? "modern");
  const [layout, setLayout] = useState<Layout>(initial.layout ?? "list");
  const [header, setHeader] = useState<HeaderStyle>(initial.header ?? "left");
  const [addStyle, setAddStyle] = useState<"circle" | "square">(initial.addStyle ?? "circle");
  const [addColor, setAddColor] = useState<string>(initial.addColor ?? "");
  const [corners, setCorners] = useState<Corners>(initial.corners ?? "soft");
  // O modo automático no preview usa o escuro; na loja segue o aparelho do cliente.
  const vars = themeVars({ mode: mode === "auto" ? "dark" : mode, accent, font });
  return (
    <ActionForm action={saveTheme} submit="Salvar aparência">
      <input type="hidden" name="mode" value={mode} /><input type="hidden" name="accent" value={accent} /><input type="hidden" name="font" value={font} /><input type="hidden" name="layout" value={layout} /><input type="hidden" name="header" value={header} /><input type="hidden" name="corners" value={corners} /><input type="hidden" name="addStyle" value={addStyle} /><input type="hidden" name="addColor" value={addColor} />
      <div className="preview"><PreviewBox addStyle={addStyle} addColor={addColor} vars={vars} name={name} accent={accent} layout={layout} header={header} corners={corners} /></div>
      <details className="adv"><summary>Fonte dos títulos <span className="muted" style={{ fontWeight: 400, fontFamily: FONTS[font].stack }}>· {FONTS[font].label}</span></summary>
        {FONT_GROUPS.map((g) => (
          <div key={g.title} style={{ marginBottom: 10 }}>
            <p className="muted" style={{ margin: "0 0 6px", fontSize: 12 }}><b>{g.title}</b> · {g.hint}</p>
            <div className="seg">{g.keys.map((k) => <button type="button" key={k} aria-pressed={font === k} style={{ fontFamily: FONTS[k].stack, fontSize: 17 }} onClick={() => setFont(k)}>{FONTS[k].label}</button>)}</div>
          </div>
        ))}
      </details>
      <details className="adv"><summary>Personalizar (opcional)</summary>
      <div className="field"><label>Modo</label>
        <div className="seg">{([["dark", "Escuro"], ["light", "Claro"], ["auto", "Automático"]] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={mode === v} onClick={() => setMode(v)}>{l}</button>)}</div></div>
      <div className="field"><label>Layout dos produtos</label>
        <div className="layout-pick">{(Object.keys(LAYOUTS) as Layout[]).map((k) => (
          <button type="button" key={k} aria-pressed={layout === k} onClick={() => setLayout(k)}><LayoutIcon kind={k} /><b>{LAYOUTS[k].label}</b><small>{LAYOUTS[k].hint}</small></button>
        ))}</div></div>
      <div className="field"><label>Cabeçalho da loja</label>
        <div className="seg">{(Object.keys(HEADERS) as HeaderStyle[]).map((k) => <button type="button" key={k} aria-pressed={header === k} onClick={() => setHeader(k)}>{HEADERS[k]}</button>)}</div></div>
      <div className="field"><label>Botão de adicionar (+)</label>
        <div className="seg">{([["circle", "Redondo"], ["square", "Quadrado"]] as const).map(([k, l]) => <button type="button" key={k} aria-pressed={addStyle === k} onClick={() => setAddStyle(k)}>{l}</button>)}</div>
        <div className="swatches" style={{ marginTop: 8 }}>
          <button type="button" className="seg-one" aria-pressed={addColor === ""} onClick={() => setAddColor("")}>Igual ao destaque</button>
          {PRESETS.map((p) => <button type="button" key={p.color} className="swatch" style={{ background: p.color }} aria-label={p.name} aria-pressed={addColor === p.color} title={p.name} onClick={() => setAddColor(p.color)} />)}
          <label className="swatch custom" title="Outra cor"><input type="color" value={addColor || accent} onChange={(e) => setAddColor(e.target.value)} aria-label="Escolher outra cor do botão" /></label>
        </div></div>
      <div className="field"><label>Cantos</label>
        <div className="seg">{(Object.keys(CORNERS) as Corners[]).map((k) => <button type="button" key={k} aria-pressed={corners === k} onClick={() => setCorners(k)}>{CORNERS[k]}</button>)}</div></div>
      <div className="field"><label>Cor de destaque</label>
        <div className="swatches">
          {PRESETS.map((p) => <button type="button" key={p.color} className="swatch" style={{ background: p.color }} aria-label={p.name} aria-pressed={accent === p.color} title={p.name} onClick={() => setAccent(p.color)} />)}
          <label className="swatch custom" title="Outra cor"><input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} aria-label="Escolher outra cor" /></label>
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

function PreviewBox({ addStyle, addColor, vars, name, accent, layout, header, corners }: { addStyle: "circle" | "square"; addColor: string; vars: string; name: string; accent: string; layout: Layout; header: HeaderStyle; corners: Corners }) {
  const style: Record<string, string> = {};
  for (const part of vars.split(";")) { const i = part.indexOf(":"); if (i > 0) style[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  const items = [{ n: "Produto de exemplo", d: "Descrição curta do item", p: "R$ 29,90" }, { n: "Outro item", d: "Mais um exemplo", p: "R$ 18,00" }];
  return (
    <div className="store pv" data-layout={layout} data-header={header} data-corners={corners} data-add={addStyle} style={{ ...style, ...addVars({ addColor: addColor || undefined }), background: "var(--bg)", color: "var(--fg)", border: "1px solid var(--line)", borderRadius: 14, padding: 16 } as React.CSSProperties}>
      <div className="pv-head"><div className="pv-logo">{name.slice(0, 2).toUpperCase()}</div><div><div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>{name}</div><div style={{ color: "var(--muted)", fontSize: 13 }}>Aberto · Entrega 30–60 min</div></div></div>
      <div className="list" style={{ marginTop: 14 }}>
        {items.map((it) => (
          <div className="item" key={it.n}>
            <div className="info"><h3>{it.n}</h3><p>{it.d}</p><span className="price">{it.p}</span></div>
            <div className="thumb">{it.n.slice(0, 2).toUpperCase()}</div>
            <span className="add">+</span>
          </div>
        ))}
      </div>
      <div style={{ background: accent, color: onColor(accent), borderRadius: "var(--r, 14px)", padding: "12px 14px", marginTop: 14, textAlign: "center", fontWeight: 700 }}>Ver pedido</div>
    </div>
  );
}
