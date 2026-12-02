import type { CSSProperties } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { panelVars } from "@/lib/theme";

/** Cor e fundo do painel do administrador (guardados na conta dele). */
export async function adminStyle(sb: SupabaseClient): Promise<CSSProperties> {
  const { data } = await sb.rpc("admin_my_theme");
  const t = (data && typeof data === "object" ? data : {}) as { panel?: string; panelBg?: string };
  return panelVars(t.panel, t.panelBg) as CSSProperties;
}
