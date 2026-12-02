import { BRAND } from "@/lib/brand";
import { LogoTrail } from "./logo-trail";

/** Logo + nome do produto, no estilo do Spoor (serifa em caixa alta, rastro vinho). */
export function Wordmark({ size = 72, tagline }: { size?: number; tagline?: string }) {
  return (
    <div className="wm">
      <LogoTrail size={size} />
      <h1 className="wm-name"><span>{BRAND.name}</span></h1>
      <div className="wm-sub"><i /><p>{BRAND.product}{tagline ? ` · ${tagline}` : ""}</p></div>
    </div>
  );
}
