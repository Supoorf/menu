"use client";
import { useEffect, useState } from "react";
import { DEFAULT_PANEL, FONT_GROUPS, FONTS, PRESETS, onColor, panelVars, themeVars, type Theme } from "@/lib/theme";
import { ActionForm } from "../action-form";
import { saveTheme } from "../actions";

export function ThemeForm({ initial, name }: { initial: Theme; name: string }) {
  const [mode, setMode] = useState(initial.mode ?? "auto");
  const [accent, setAccent] = useState(initial.accent ?? PRESETS[0].color);
  const [font, setFont] = useState(initial.font ?? "modern");
  const [panel, setPanel] = useState(initial.panel ?? DEFAULT_PANEL);
  // Prévia ao vivo: aplica a cor do painel na tela enquanto o lojista escolhe.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".app-theme");
    if (el) for (const [k, v] of Object.entries(panelVars(panel))) el.style.setProperty(k, v);
  }, [panel]);
  // O modo automático no preview usa o escuro; na loja segue o aparelho do cliente.
  const vars = themeVars({ mode: mode === "auto" ? "dark" : mode, accent, font });
  return (
    <ActionForm action={saveTheme} submit="Salvar aparência">
      <input type="hidden" name="mode" value={mode} /><input type="hidden" name="accent" value={accent} /><input type="hidden" name="font" value={font} /><input type="hidden" name="panel" value={panel} />
      <div className="field"><label>Modo</label>
        <div className="seg">{([["dark", "Escuro"], ["light", "Claro"], ["auto", "Automático"]] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={mode === v} onClick={() => setMode(v)}>{l}</button>)}</div></div>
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
      <div className="preview">
        <PreviewBox vars={vars} name={name} accent={accent} />
      </div>
    </ActionForm>
  );
}

function PreviewBox({ vars, name, accent }: { vars: string; name: string; accent: string }) {
  const style: Record<string, string> = {};
  for (const part of vars.split(";")) { const i = part.indexOf(":"); if (i > 0) style[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  return (
    <div style={{ ...style, background: "var(--bg)", color: "var(--fg)", border: "1px solid var(--line)", borderRadius: 14, padding: 16 } as React.CSSProperties}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>{name}</div>
      <div style={{ color: "var(--muted)", fontSize: 13, margin: "2px 0 12px" }}>Aberto · Entrega 30–60 min</div>
      <div style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div><b>Produto de exemplo</b><div style={{ color: "var(--muted)", fontSize: 13 }}>Descrição curta do item</div><b>R$ 29,90</b></div>
        <span style={{ background: accent, color: onColor(accent), width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", fontWeight: 700 }}>+</span>
      </div>
      <div style={{ background: accent, color: onColor(accent), borderRadius: 12, padding: "12px 14px", marginTop: 12, textAlign: "center", fontWeight: 700 }}>Ver pedido</div>
    </div>
  );
}
