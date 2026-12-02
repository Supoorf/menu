"use client";
import { useEffect, useState } from "react";
import { PANEL_BGS, PANEL_COLORS, type PanelBg, DEFAULT_PANEL, panelVars } from "@/lib/theme";
import { ActionForm } from "../action-form";
import { savePanel, type Result } from "../actions";

export function PanelForm({ panel, bg, action = savePanel }: { panel?: string; bg?: PanelBg; action?: (prev: Result, form: FormData) => Promise<Result> }) {
  const [color, setColor] = useState(panel ?? DEFAULT_PANEL);
  const [back, setBack] = useState<PanelBg>(bg ?? "black");
  // Prévia ao vivo: aplica na tela enquanto escolhe.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".app-theme");
    if (el) for (const [k, v] of Object.entries(panelVars(color, back))) el.style.setProperty(k, v);
  }, [color, back]);
  return (
    <ActionForm action={action} submit="Salvar painel">
      <input type="hidden" name="panel" value={color} /><input type="hidden" name="panelBg" value={back} />
      <div className="field"><label>Cor de destaque</label>
        <div className="swatches">
          {PANEL_COLORS.map((p) => <button type="button" key={p.color} className="swatch" style={{ background: p.color }} aria-label={p.name} aria-pressed={color === p.color} title={p.name} onClick={() => setColor(p.color)} />)}
          <label className="swatch custom" title="Outra cor"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Escolher outra cor do painel" /></label>
        </div></div>
      <div className="field"><label>Fundo</label>
        <div className="seg">{(Object.keys(PANEL_BGS) as PanelBg[]).map((k) => <button type="button" key={k} aria-pressed={back === k} onClick={() => setBack(k)}>{PANEL_BGS[k].label}</button>)}</div></div>
    </ActionForm>
  );
}
