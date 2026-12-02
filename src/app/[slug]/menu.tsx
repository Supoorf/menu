"use client";
import { useMemo, useState } from "react";
import type { Category, Product, Store } from "@/lib/types";

const money = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const Pic = ({ src, label }: { src: string; label: string }) => (src ? <img src={src} alt="" /> : <>{initials(label)}</>);

export default function Menu({ store, categories, products }: { store: Store; categories: Category[]; products: Product[] }) {
  const [cat, setCat] = useState("all");
  const [term, setTerm] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"delivery" | "pickup">("delivery");
  const [form, setForm] = useState({ name: "", addr: "", pay: store.payments[0] ?? "", obs: "" });
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const entries = Object.entries(cart).filter(([id]) => byId.has(id));
  const count = entries.reduce((n, [, q]) => n + q, 0);
  const total = entries.reduce((s, [id, q]) => s + q * byId.get(id)!.price, 0);
  const change = (id: string, d: number) => setCart((c) => {
    const q = Math.max(0, (c[id] ?? 0) + d);
    const next = { ...c };
    if (q) next[id] = q; else delete next[id];
    if (!Object.keys(next).length) setOpen(false);
    return next;
  });

  const t = term.trim().toLowerCase();
  const groups = [...categories, { id: "", name: "Outros", store_id: store.id, position: 999 } as Category]
    .filter((c) => cat === "all" || cat === c.id)
    .map((c) => ({ c, items: products.filter((p) => (p.category_id ?? "") === c.id && (!t || `${p.name} ${p.description}`.toLowerCase().includes(t))) }))
    .filter((g) => g.items.length);

  function order() {
    const items = entries.map(([id, q]) => `${q}x ${byId.get(id)!.name} — ${money(q * byId.get(id)!.price)}`).join("\n");
    return [`*Novo pedido — ${store.name}*`, "", items, "", `*Total: ${money(total)}*`, "",
      `Nome: ${form.name.trim() || "(não informado)"}`,
      mode === "delivery" ? `Entrega: ${form.addr.trim() || "(endereço não informado)"}` : "Retirada no local",
      form.pay ? `Pagamento: ${form.pay}` : "", form.obs.trim() ? `Obs.: ${form.obs.trim()}` : ""].filter(Boolean).join("\n");
  }
  function send() {
    const msg = order();
    setText(msg);
    if (store.whatsapp) window.open(`https://wa.me/${store.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  }

  const Qty = ({ id }: { id: string }) => (
    <span className="qty"><button onClick={() => change(id, -1)} aria-label="Remover um">−</button><span>{cart[id]}</span><button onClick={() => change(id, 1)} aria-label="Adicionar um">+</button></span>
  );

  return (
    <>
      <div className="cover" style={store.cover_url ? { backgroundImage: `url("${store.cover_url}")` } : undefined} />
      <div className="wrap">
        <div className="head">
          <div className="logo"><Pic src={store.logo_url} label={store.name} /></div>
          <div style={{ minWidth: 0, flex: 1 }}><h1>{store.name}</h1></div>
        </div>
        <div className="meta">{store.open_text && <b>{store.open_text}</b>}{store.info.map((i) => <span key={i}>{i}</span>)}</div>
        <div className="links">
          {store.whatsapp && <a href={`https://wa.me/${store.whatsapp}`} target="_blank" rel="noopener">WhatsApp</a>}
          {store.instagram && <a href={`https://instagram.com/${store.instagram}`} target="_blank" rel="noopener">Instagram</a>}
        </div>
        <div className="sticky">
          <input className="search" type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Buscar no cardápio" aria-label="Buscar no cardápio" />
          <div className="tabs">
            {[{ id: "all", name: "Todos" }, ...categories].map((c) => <button key={c.id} className="tab" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</button>)}
          </div>
        </div>
        {groups.map(({ c, items }) => (
          <section key={c.id || "none"}>
            <h2 className="cat">{c.name}</h2>
            <div className="list">
              {items.map((p) => (
                <div className="item" key={p.id}>
                  <div className="info"><h3>{p.name}</h3><p>{p.description}</p><span className="price">{money(p.price)}</span></div>
                  <div className="thumb"><Pic src={p.image_url} label={p.name} /></div>
                  {cart[p.id] ? <span className="qty"><button onClick={() => change(p.id, -1)} aria-label="Remover um">−</button><span>{cart[p.id]}</span><button onClick={() => change(p.id, 1)} aria-label="Adicionar um">+</button></span>
                    : <button className="add" onClick={() => change(p.id, 1)} aria-label={`Adicionar ${p.name}`}>+</button>}
                </div>
              ))}
            </div>
          </section>
        ))}
        {!groups.length && <p className="empty">{products.length ? "Nenhum item encontrado." : "Este cardápio ainda não tem produtos."}</p>}
      </div>

      {count > 0 && !open && (
        <div className="bar"><button onClick={() => setOpen(true)}><span>{count} {count === 1 ? "item" : "itens"}</span><span>Ver pedido</span><span>{money(total)}</span></button></div>
      )}

      {open && (
        <div className="sheet" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="panel" role="dialog" aria-label="Seu pedido">
            <h2>Seu pedido <button className="x" onClick={() => setOpen(false)} aria-label="Fechar">✕</button></h2>
            {entries.map(([id]) => (
              <div className="line" key={id}><div className="n">{byId.get(id)!.name}<small>{money(byId.get(id)!.price)} cada</small></div><Qty id={id} /></div>
            ))}
            <div className="total"><span>Total</span><span>{money(total)}</span></div>
            <div className="field"><label htmlFor="cname">Seu nome</label><input id="cname" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="field"><label>Como quer receber</label>
              <div className="seg"><button type="button" aria-pressed={mode === "delivery"} onClick={() => setMode("delivery")}>Entrega</button><button type="button" aria-pressed={mode === "pickup"} onClick={() => setMode("pickup")}>Retirada</button></div></div>
            {mode === "delivery" && <div className="field"><label htmlFor="addr">Endereço completo</label><input id="addr" autoComplete="street-address" placeholder="Rua, número, bairro" value={form.addr} onChange={(e) => setForm({ ...form, addr: e.target.value })} /></div>}
            {store.payments.length > 0 && <div className="field"><label htmlFor="pay">Pagamento</label><select id="pay" value={form.pay} onChange={(e) => setForm({ ...form, pay: e.target.value })}>{store.payments.map((p) => <option key={p}>{p}</option>)}</select></div>}
            <div className="field"><label htmlFor="obs">Observações</label><textarea id="obs" rows={2} value={form.obs} onChange={(e) => setForm({ ...form, obs: e.target.value })} placeholder="Ex.: sem cebola, troco para 100" /></div>
            <button className="send" onClick={send}>Enviar pedido pelo WhatsApp</button>
            {text && (
              <>
                <p className="note">Se o WhatsApp não abriu, copie o texto abaixo e envie{store.whatsapp ? <> para <b>+{store.whatsapp}</b></> : null}.</p>
                <div className="out">{text}</div>
                <button className="send" style={{ marginTop: 10, background: "var(--accent)", color: "var(--accent-fg)" }}
                  onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* seleção manual */ } }}>{copied ? "Copiado" : "Copiar pedido"}</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
