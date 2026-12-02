import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Category, Option, OptionGroup, Product, Store, Zone } from "@/lib/types";
import { fontsHref, readTheme, themeCss } from "@/lib/theme";
import Menu, { type PublicProduct } from "./menu";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await (await supabase()).from("stores").select("name").eq("slug", slug).maybeSingle();
  return { title: data?.name ?? "Cardápio" };
}

export const dynamic = "force-dynamic";

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const sb = await supabase();
  const { data: store } = await sb.from("stores").select("*").eq("slug", slug).maybeSingle<Store>();
  if (!store) notFound();
  const { data: status } = await sb.rpc("store_status", { p_slug: slug });
  if (status && status !== "ok") return <main className="center"><div className="card" style={{ textAlign: "center" }}><h1 style={{ marginTop: 0 }}>Cardápio indisponível</h1><p className="muted">Esta loja está temporariamente fora do ar.</p></div></main>;
  const [cats, prods, grps, opts, links, zones] = await Promise.all([
    sb.from("categories").select("*").eq("store_id", store.id).order("position"),
    sb.from("products").select("*").eq("store_id", store.id).eq("active", true).order("position").order("name"),
    sb.from("option_groups").select("*").eq("store_id", store.id).order("position"),
    sb.from("options").select("*, option_groups!inner(store_id)").eq("option_groups.store_id", store.id).eq("active", true).order("position"),
    sb.from("product_option_groups").select("product_id, group_id, products!inner(store_id)").eq("products.store_id", store.id),
    sb.from("delivery_zones").select("*").eq("store_id", store.id).order("position"),
  ]);
  const groups = (grps.data ?? []) as OptionGroup[];
  const options = (opts.data ?? []) as Option[];
  const byProduct = new Map<string, string[]>();
  for (const l of (links.data ?? []) as { product_id: string; group_id: string }[]) byProduct.set(l.product_id, [...(byProduct.get(l.product_id) ?? []), l.group_id]);
  const products: PublicProduct[] = ((prods.data ?? []) as Product[]).map((p) => ({
    ...p,
    price: Number(p.price),
    groups: (byProduct.get(p.id) ?? []).flatMap((gid) => {
      const g = groups.find((x) => x.id === gid);
      return g ? [{ id: g.id, name: g.name, min: g.min_select, max: g.max_select, options: options.filter((o) => o.group_id === g.id).map((o) => ({ id: o.id, name: o.name, price: Number(o.price_delta) })) }] : [];
    }).filter((g) => g.options.length > 0),
  }));
  const { owner_id: _owner, ...publicStore } = store;
  void _owner;
  const theme = readTheme(store.theme);
  const css = themeCss(theme);
  const fontLink = fontsHref([theme.font ?? "modern"]);
  return <>{fontLink && <link rel="stylesheet" href={fontLink} precedence="default" />}{css && <style>{css}</style>}<Menu store={publicStore} categories={(cats.data ?? []) as Category[]} products={products} zones={((zones.data ?? []) as Zone[]).map((z) => ({ ...z, fee: Number(z.fee) }))} /></>;
}
