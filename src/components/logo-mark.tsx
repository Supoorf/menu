// Marca do Spoor Menu: um rastro de pontos que gira e diminui até o centro, como um prato visto de cima.
const N = 46;
const DOTS = Array.from({ length: N }, (_, i) => {
  const t = i / (N - 1), ang = t * 2.6 * Math.PI * 2 - Math.PI / 2, rad = 82 * (1 - 0.93 * t);
  return { x: 100 + rad * Math.cos(ang), y: 100 + rad * Math.sin(ang), r: 8.5 - 6.6 * Math.pow(t, 0.8), o: 1 - 0.5 * t };
});

export function LogoMark({ size = 72, className }: { size?: number; className?: string }) {
  return (
    <svg role="img" aria-label="Spoor Menu" viewBox="6 6 188 188" width={size} height={size} className={className} xmlns="http://www.w3.org/2000/svg">
      {DOTS.map((d, i) => <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r.toFixed(2)} fill="#e11d2e" opacity={d.o.toFixed(2)} />)}
      <circle cx="100" cy="100" r="5" fill="#ff8a97" />
    </svg>
  );
}
