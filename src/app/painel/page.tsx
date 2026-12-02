import Link from "next/link";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Category, Product, Store } from "@/lib/types";
import { sair } from "../entrar/actions";
import { deleteCategory, deleteProduct } from "./actions";
import { CategoryForm, ProductForm, StoreForm } from "./forms";

const money = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export default async function Painel() {
  const sb = await supabase();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect("/entrar");
  const { data: store } = await sb.from("stores").select("*").eq("owner_id", auth.user.id).maybeSingle<Store>();
  const [{ data: cats }, { data: prods }] = store
    ? await Promise.all([
        sb.from("categories").select("*").eq("store_id", store.id).order("position"),
        sb.from("products").select("*").eq("store_id", store.id).order("position").order("name"),
      ])
    : [{ data: [] }, { data: [] }];
  const categories = (cats ?? []) as Category[];
  const products = (prods ?? []) as Product[];

  return (
    <div className="wrap" style={{ maxWidth: 820, paddingBottom: 40 }}>
      <div className="top">
        <h1>Painel</h1>
        <div style={{ display: "flex", gap: 8 }}>
          {store && <Link className="btn ghost" href={`/${store.slug}`} target="_blank">Ver cardápio</Link>}
          <form action={sair}><button className="btn ghost">Sair</button></form>
        </div>
      </div>

      <StoreForm store={store} />

      {store && (
        <>
          <section className="card">
            <h2>Categorias</h2>
            <CategoryForm />
            {categories.map((c) => (
              <div className="prow" key={c.id}>
                <div className="n">{c.name}</div>
                <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="btn danger">Excluir</button></form>
              </div>
            ))}
            {!categories.length && <p className="note">Crie a primeira categoria (ex.: Lanches, Bebidas).</p>}
          </section>

          <section className="card">
            <h2>Produtos</h2>
            <details>
              <summary className="btn">Novo produto</summary>
              <ProductForm categories={categories} />
            </details>
            {products.map((p) => (
              <details key={p.id} className="prow" style={{ display: "block" }}>
                <summary style={{ display: "flex", gap: 12, alignItems: "center", cursor: "pointer", listStyle: "none" }}>
                  <div className="thumb" style={{ width: 56, height: 56, borderRadius: 10, fontSize: 18 }}>{p.image_url ? <img src={p.image_url} alt="" /> : p.name.slice(0, 2).toUpperCase()}</div>
                  <div className="n" style={{ flex: 1, minWidth: 0 }}>{p.name}<small style={{ color: "var(--muted)", display: "block" }}>{money(p.price)}{p.active ? "" : " · oculto"}</small></div>
                  <span className="btn ghost">Editar</span>
                </summary>
                <ProductForm categories={categories} product={p} />
                <form action={deleteProduct} style={{ marginTop: 8 }}><input type="hidden" name="id" value={p.id} /><button className="btn danger">Excluir produto</button></form>
              </details>
            ))}
            {!products.length && <p className="note">Nenhum produto ainda.</p>}
          </section>
        </>
      )}
    </div>
  );
}
