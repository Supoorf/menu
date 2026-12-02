"use client";
import { useActionState } from "react";
import { addCategory, saveProduct, saveStore } from "./actions";
import type { Category, Product, Store } from "@/lib/types";

function Msg({ s }: { s: { error?: string; ok?: string } | null }) {
  return s?.error ? <p className="err" role="alert">{s.error}</p> : s?.ok ? <p className="ok">{s.ok}</p> : null;
}

export function StoreForm({ store }: { store: Store | null }) {
  const [s, action, pending] = useActionState(saveStore, null);
  return (
    <form className="card" action={action}>
      <h2>Dados da loja</h2>
      <div className="grid2">
        <div className="field"><label htmlFor="name">Nome da loja</label><input id="name" name="name" defaultValue={store?.name ?? ""} required /></div>
        <div className="field"><label htmlFor="slug">Link do cardápio</label><input id="slug" name="slug" defaultValue={store?.slug ?? ""} placeholder="minha-loja" required /></div>
        <div className="field"><label htmlFor="whatsapp">WhatsApp (55 + DDD + número)</label><input id="whatsapp" name="whatsapp" inputMode="numeric" defaultValue={store?.whatsapp ?? ""} placeholder="5518999999999" /></div>
        <div className="field"><label htmlFor="instagram">Instagram (sem @)</label><input id="instagram" name="instagram" defaultValue={store?.instagram ?? ""} /></div>
        <div className="field"><label htmlFor="logo">Logo</label><input id="logo" name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></div>
        <div className="field"><label htmlFor="cover">Capa</label><input id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" /></div>
        <div className="field"><label htmlFor="open_text">Aviso de funcionamento</label><input id="open_text" name="open_text" defaultValue={store?.open_text ?? "Aberto agora"} /></div>
        <div className="field"><label htmlFor="payments">Formas de pagamento (uma por linha)</label><textarea id="payments" name="payments" rows={3} defaultValue={(store?.payments ?? ["Pix", "Cartão na entrega", "Dinheiro"]).join("\n")} /></div>
      </div>
      <div className="field"><label htmlFor="info">Informações (uma por linha: cidade, tempo de entrega, taxa…)</label><textarea id="info" name="info" rows={3} defaultValue={(store?.info ?? []).join("\n")} /></div>
      <Msg s={s} />
      <button className="btn" disabled={pending}>{pending ? "Salvando…" : "Salvar loja"}</button>
    </form>
  );
}

export function CategoryForm() {
  const [s, action, pending] = useActionState(addCategory, null);
  return (
    <form action={action} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
      <input name="name" placeholder="Nova categoria" aria-label="Nome da categoria" style={{ flex: 1 }} />
      <button className="btn" disabled={pending}>Adicionar</button>
      <Msg s={s} />
    </form>
  );
}

export function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const [s, action, pending] = useActionState(saveProduct, null);
  return (
    <form action={action} style={{ marginTop: 10 }}>
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="grid2">
        <div className="field"><label>Nome<input name="name" defaultValue={product?.name ?? ""} required /></label></div>
        <div className="field"><label>Preço (R$)<input name="price" inputMode="decimal" defaultValue={product?.price ?? ""} required /></label></div>
        <div className="field"><label>Categoria
          <select name="category_id" defaultValue={product?.category_id ?? ""}><option value="">Sem categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
        <div className="field"><label>Foto<input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label></div>
      </div>
      <div className="field"><label>Descrição<textarea name="description" rows={2} defaultValue={product?.description ?? ""} /></label></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Visível no cardápio</label>
      <Msg s={s} />
      <button className="btn" style={{ marginTop: 10 }} disabled={pending}>{product ? "Salvar produto" : "Criar produto"}</button>
    </form>
  );
}
