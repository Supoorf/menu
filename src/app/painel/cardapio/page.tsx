import { requireStore } from "@/lib/store";
import { money } from "@/lib/format";
import type { Category, Option, OptionGroup, Product } from "@/lib/types";
import { ActionForm } from "../action-form";
import { addCategory, addGroup, addOption, deleteCategory, deleteGroup, deleteOption, deleteProduct, saveProduct, toggleProduct } from "../actions";

function ProductForm({ categories, groups, product, linked }: { categories: Category[]; groups: OptionGroup[]; product?: Product; linked?: Set<string> }) {
  return (
    <ActionForm action={saveProduct} submit={product ? "Salvar produto" : "Criar produto"} reset={!product}>
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="grid2" style={{ marginTop: 10 }}>
        <div className="field"><label>Nome<input name="name" defaultValue={product?.name ?? ""} required /></label></div>
        <div className="field"><label>Preço (R$)<input name="price" inputMode="decimal" defaultValue={product?.price ?? ""} required /></label></div>
        <div className="field"><label>Categoria
          <select name="category_id" defaultValue={product?.category_id ?? ""}><option value="">Sem categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
        <div className="field"><label>Estoque <span className="muted">· unidades; vazio = sem controle</span><input name="stock" type="number" min={0} max={100000} inputMode="numeric" defaultValue={product?.stock ?? ""} placeholder="Ex.: 12" /></label></div>
        <div className="field"><label>Foto <span className="muted">· quadrada, 800×800 px</span><input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label></div>
      </div>
      <div className="field"><label>Descrição<textarea name="description" rows={2} defaultValue={product?.description ?? ""} /></label></div>
      {groups.length > 0 && (
        <div className="field"><label>Opções deste produto</label>
          <div className="checks">{groups.map((g) => <label key={g.id} className="check"><input type="checkbox" name="groups" value={g.id} defaultChecked={linked?.has(g.id)} /> {g.name}</label>)}</div></div>
      )}
      <label className="check" style={{ marginBottom: 10 }}><input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Visível no cardápio</label>
    </ActionForm>
  );
}

export default async function Cardapio() {
  const { sb, store } = await requireStore();
  const [cats, prods, grps, opts, links] = await Promise.all([
    sb.from("categories").select("*").eq("store_id", store.id).order("position"),
    sb.from("products").select("*").eq("store_id", store.id).order("position").order("name"),
    sb.from("option_groups").select("*").eq("store_id", store.id).order("position"),
    sb.from("options").select("*, option_groups!inner(store_id)").eq("option_groups.store_id", store.id).order("position"),
    sb.from("product_option_groups").select("product_id, group_id, products!inner(store_id)").eq("products.store_id", store.id),
  ]);
  const categories = (cats.data ?? []) as Category[];
  const products = (prods.data ?? []) as Product[];
  const groups = (grps.data ?? []) as OptionGroup[];
  const options = (opts.data ?? []) as Option[];
  const linkSet = new Map<string, Set<string>>();
  for (const l of (links.data ?? []) as { product_id: string; group_id: string }[]) linkSet.set(l.product_id, (linkSet.get(l.product_id) ?? new Set()).add(l.group_id));
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="page">
      <h1>Cardápio</h1>

      <section className="card">
        <h2>Categorias</h2>
        <ActionForm action={addCategory} submit="Adicionar" reset className="inline">
          <div className="field"><input name="name" placeholder="Nova categoria (ex.: Lanches)" aria-label="Nome da categoria" /></div>
        </ActionForm>
        <div className="tagrow">
          {categories.map((c) => (
            <form key={c.id} action={deleteCategory} className="tag">{c.name}<input type="hidden" name="id" value={c.id} /><button aria-label={`Excluir ${c.name}`}>✕</button></form>
          ))}
          {!categories.length && <span className="muted">Crie a primeira categoria.</span>}
        </div>
      </section>

      <section className="card">
        <h2>Opções dos produtos</h2>
        <p className="muted" style={{ marginTop: 0 }}>Grupos como “Tamanho” (escolha 1, obrigatório) ou “Adicionais” (até 3, opcional). Depois ligue o grupo ao produto.</p>
        <ActionForm action={addGroup} submit="Criar grupo" reset>
          <div className="inline">
            <div className="field" style={{ flex: 2 }}><label>Nome do grupo<input name="name" placeholder="Ex.: Tamanho" /></label></div>
            <div className="field"><label>Mínimo<input name="min" inputMode="numeric" defaultValue="0" /></label></div>
            <div className="field"><label>Máximo<input name="max" inputMode="numeric" defaultValue="1" /></label></div>
          </div>
        </ActionForm>
        <div style={{ marginTop: 14 }}>
          {groups.map((g) => (
            <div className="group" key={g.id}>
              <div className="group-head">
                <h3>{g.name} <span className="muted">· {g.min_select > 0 ? `obrigatório, escolha ${g.min_select === g.max_select ? g.min_select : `${g.min_select} a ${g.max_select}`}` : `opcional, até ${g.max_select}`}</span></h3>
                <form action={deleteGroup}><input type="hidden" name="id" value={g.id} /><button className="btn sm danger">Excluir grupo</button></form>
              </div>
              <div className="tagrow">
                {options.filter((o) => o.group_id === g.id).map((o) => (
                  <form key={o.id} action={deleteOption} className="tag">{o.name}{o.price_delta > 0 ? ` +${money(o.price_delta)}` : ""}<input type="hidden" name="id" value={o.id} /><button aria-label={`Excluir ${o.name}`}>✕</button></form>
                ))}
              </div>
              <ActionForm action={addOption} submit="Adicionar opção" reset>
                <input type="hidden" name="group_id" value={g.id} />
                <div className="inline">
                  <div className="field" style={{ flex: 2 }}><input name="name" placeholder="Nome da opção" aria-label="Nome da opção" /></div>
                  <div className="field"><input name="price" inputMode="decimal" placeholder="+ R$ (0 = grátis)" aria-label="Valor adicional" /></div>
                </div>
              </ActionForm>
            </div>
          ))}
          {!groups.length && <p className="muted">Nenhum grupo ainda.</p>}
        </div>
      </section>

      <section className="card">
        <h2>Produtos</h2>
        <details className="edit">
          <summary className="btn">Novo produto</summary>
          <ProductForm categories={categories} groups={groups} />
        </details>
        {products.map((p) => (
          <div key={p.id} className="prodwrap">
          <details className="edit prow" style={{ display: "block", flex: 1, minWidth: 0 }}>
            <summary style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div className="thumb" style={{ width: 56, height: 56, borderRadius: 10, fontSize: 18 }}>{p.image_url ? <img src={p.image_url} alt="" /> : p.name.slice(0, 2).toUpperCase()}</div>
              <div className="n" style={{ flex: 1, minWidth: 0 }}>{p.name}<small style={{ color: "var(--muted)", display: "block" }}>{money(p.price)} · {catName.get(p.category_id ?? "") ?? "Sem categoria"}{p.active ? "" : " · oculto"}{p.stock !== null && p.stock !== undefined ? (p.stock === 0 ? " · ESGOTADO" : ` · estoque: ${p.stock}`) : ""}</small></div>
              <span className="btn ghost sm">Editar</span>
            </summary>
            <ProductForm categories={categories} groups={groups} product={p} linked={linkSet.get(p.id)} />
            <form action={deleteProduct} style={{ marginTop: 8 }}><input type="hidden" name="id" value={p.id} /><button className="btn sm danger">Excluir produto</button></form>
          </details>
          <form action={toggleProduct}>
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={p.active ? "0" : "1"} />
            <button className={`switch ${p.active ? "on" : ""}`} role="switch" aria-checked={p.active} title={p.active ? "Visível na loja. Clique para ocultar" : "Oculto. Clique para mostrar"}><span /></button>
          </form>
          </div>
        ))}
        {!products.length && <p className="muted">Nenhum produto ainda.</p>}
      </section>
    </div>
  );
}
