"use server";
import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase";

export async function setSuspended(f: FormData) {
  const sb = await supabase();
  await sb.rpc("admin_set_suspended", { p_store: String(f.get("id")), p_value: f.get("value") === "1" });
  revalidatePath("/admin");
}
export async function resolveReport(f: FormData) {
  const sb = await supabase();
  await sb.rpc("admin_resolve_report", { p_id: String(f.get("id")), p_value: f.get("value") === "1" });
  revalidatePath("/admin");
}
