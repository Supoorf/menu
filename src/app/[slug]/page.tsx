import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Category, Product, Store } from "@/lib/types";
import Menu from "./menu";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await (await supabase()).from("stores").select("name").eq("slug", slug).maybeSingle();
  return { title: data?.name ?? "Cardápio" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const sb = await supabase();
  const { data: store } = await sb.from("stores").select("*").eq("slug", slug).maybeSingle<Store>();
  if (!store) notFound();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    sb.from("categories").select("*").eq("store_id", store.id).order("position"),
    sb.from("products").select("*").eq("store_id", store.id).eq("active", true).order("position").order("name"),
  ]);
  return <Menu store={store} categories={(cats ?? []) as Category[]} products={(prods ?? []) as Product[]} />;
}
