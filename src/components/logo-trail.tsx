// Marca do Spoor: um S feito de pontos que diminuem (o rastro). Vetor puro; os pontos são calculados uma vez sobre uma curva.
type Pt = [number, number];
const SEGS: [Pt, Pt, Pt, Pt][] = [
  [[138, 52], [120, 8], [40, 14], [52, 62]],
  [[52, 62], [62, 104], [150, 94], [146, 142]],
  [[146, 142], [142, 188], [62, 190], [44, 150]],
];

function bez([p0, p1, p2, p3]: [Pt, Pt, Pt, Pt], t: number): Pt {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

// Curva densa com comprimento acumulado, para espaçar os pontos de forma uniforme.
const DENSE: { p: Pt; len: number }[] = [];
{
  let len = 0, prev: Pt | null = null;
  for (const seg of SEGS) {
    for (let i = 0; i <= 300; i++) {
      const p = bez(seg, i / 300);
      if (prev) len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      DENSE.push({ p, len });
      prev = p;
    }
  }
}
const TOTAL = DENSE[DENSE.length - 1].len;

function dotsAt(n: number) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, target = TOTAL * t;
    const hit = DENSE.find((d) => d.len >= target) ?? DENSE[DENSE.length - 1];
    return { x: hit.p[0], y: hit.p[1], r: 9.5 - 7.6 * Math.pow(t, 0.8), o: 1 - 0.55 * t };
  });
}

export function LogoTrail({ size = 100, dots = 26, color = "#F01414", outline = "#000", className }: { size?: number; dots?: number; color?: string; outline?: string | null; className?: string }) {
  const pts = dotsAt(dots);
  const minR = dots < 18 ? 2.2 : 0;
  return (
    <svg role="img" aria-label="Spoor Menu" viewBox="28 14 132 172" height={size} width={(size * 132) / 172} className={className} xmlns="http://www.w3.org/2000/svg">
      {pts.map((d, i) => <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={Math.max(d.r, minR).toFixed(2)} fill={color} opacity={d.o.toFixed(2)} stroke={outline ?? "none"} strokeWidth={outline ? 2.6 : 0} paintOrder="stroke" />)}
    </svg>
  );
}
