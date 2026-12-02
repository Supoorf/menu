"use client";
import { useEffect, useRef, useState } from "react";

const GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ01<>/{}$#%&*+=";
const noMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Texto que "decodifica": letras aleatórias até assentar no texto final, uma por vez. */
function Decode({ text, delay = 0, replay }: { text: string; delay?: number; replay: number }) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (noMotion()) { setOut(text); return; }
    let raf = 0, start = 0;
    const total = 900;
    const t0 = setTimeout(function run() {
      const tick = (now: number) => {
        if (!start) start = now;
        const p = Math.min(1, (now - start) / total);
        const fixed = Math.floor(p * text.length);
        setOut(text.split("").map((c, i) => (c === " " || i < fixed ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
        if (p < 1) raf = requestAnimationFrame(tick); else setOut(text);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => { clearTimeout(t0); cancelAnimationFrame(raf); };
  }, [text, delay, replay]);
  return <span aria-label={text}>{out}</span>;
}

/** Lista de frases com efeito Matrix: entram em sequência e uma delas é recodificada de tempos em tempos. */
export function MatrixList({ items }: { items: string[] }) {
  const [replays, setReplays] = useState<number[]>(() => items.map(() => 0));
  useEffect(() => {
    if (noMotion()) return;
    const id = setInterval(() => setReplays((r) => { const n = [...r]; const i = Math.floor(Math.random() * n.length); n[i] += 1; return n; }), 4200);
    return () => clearInterval(id);
  }, []);
  return (
    <ul className="matrix-list">
      {items.map((t, i) => <li key={t}><Decode text={t} delay={400 + i * 450} replay={replays[i]} /></li>)}
    </ul>
  );
}

/** Chuva de caracteres bem discreta no fundo (vinho). Pausa com a aba escondida e respeita "reduzir movimento". */
export function MatrixRain() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || noMotion()) return;
    const ctx = cv.getContext("2d")!;
    const size = 16;
    let w = 0, h = 0, cols: number[] = [], raf = 0, last = 0;
    const fit = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      cols = Array.from({ length: Math.ceil(w / size) }, () => Math.random() * -40);
    };
    fit();
    window.addEventListener("resize", fit);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || now - last < 70) return;
      last = now;
      ctx.fillStyle = "rgba(0,0,0,.16)"; ctx.fillRect(0, 0, w, h);
      ctx.font = `${size}px monospace`;
      cols.forEach((y, i) => {
        const ch = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        ctx.fillStyle = Math.random() < 0.04 ? "#ff8a97" : "#8a1226";
        ctx.fillText(ch, i * size, y * size);
        cols[i] = y * size > h && Math.random() > 0.975 ? Math.random() * -10 : y + 1;
      });
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
  }, []);
  return <canvas ref={ref} className="matrix-rain" aria-hidden="true" />;
}
