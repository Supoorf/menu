"use client";
import { useEffect, useMemo, useState } from "react";
import { initials, isOpenNow, money } from "@/lib/format";
import { addVars, readTheme } from "@/lib/theme";
import type { Category, Product, Store, Zone } from "@/lib/types";
import { placeOrder, quoteCoupon, reportStore, type PlaceResult } from "./actions";

type PGroup = { id: string; name: string; min: number; max: number; options: { id: string; name: string; price: number }[] };
export type PublicProduct = Product & { groups: PGroup[] };
type Line = { key: string; productId: string; name: string; unit: number; qty: number; options: { id: string; name: string }[]; notes: string };
type PublicStore = Omit<Store, "owner_id">;

const Pic = ({ src, label }: { src: string; label: string }) => (src ? <img src={src} alt="" /> : <>{initials(label)}</>);
const KEY = "cardapio-cliente";
/** Por enquanto o fechamento só pede nome, WhatsApp e (opcional) endereço. Mude para true para voltar Pagamento e Observações. */
const SHOW_PAY = false;

export default function Menu({ store, categories, products, zones }: { store: PublicStore; categories: Category[]; products: PublicProduct[]; zones: Zone[] }) {
  const [cat, setCat] = useState("all");
  const [term, setTerm] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [picking, setPicking] = useState<PublicProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [open, setOpen] = useState(true);
  const [done, setDone] = useState<(PlaceResult & { ok: true; pendingAddress?: boolean }) | null>(null);

  useEffect(() => { setOpen(store.accepting_orders && isOpenNow(store.hours)); }, [store.accepting_orders, store.hours]);

  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const qtyOf = (id: string) => lines.filter((l) => l.productId === id).reduce((n, l) => n + l.qty, 0);
  const bump = (key: string, d: number) => setLines((ls) => ls.flatMap((l) => {
    if (l.key !== key) return [l];
    const prod = products.find((x) => x.id === l.productId);
    const others = ls.filter((o) => o.productId === l.productId && o.key !== key).reduce((n, o) => n + o.qty, 0);
    const cap = Math.min(99, prod && prod.stock !== null && prod.stock !== undefined ? Math.max(0, prod.stock - others) : 99);
    return l.qty + d > 0 ? [{ ...l, qty: Math.min(cap, l.qty + d) }] : [];
  }));
  const add = (line: Omit<Line, "key">) => setLines((ls) => {
    const same = ls.find((l) => l.productId === line.productId && l.notes === line.notes && l.options.map((o) => o.id).sort().join() === line.options.map((o) => o.id).sort().join());
    const prod = products.find((x) => x.id === line.productId);
    const inCart = ls.filter((o) => o.productId === line.productId).reduce((n, o) => n + o.qty, 0);
    const room = prod && prod.stock !== null && prod.stock !== undefined ? Math.max(0, prod.stock - inCart) : 99;
    const add = Math.min(line.qty, room);
    if (add < 1) return ls;
    return same ? ls.map((l) => (l === same ? { ...l, qty: Math.min(99, l.qty + add) } : l)) : [...ls, { ...line, qty: add, key: crypto.randomUUID() }];
  });
  useEffect(() => { if (!lines.length) setCartOpen(false); }, [lines.length]);

  const t = term.trim().toLowerCase();
  const groups = [...categories, { id: "", name: "Outros", store_id: store.id, position: 999 } as Category]
    .filter((c) => cat === "all" || cat === c.id)
    .map((c) => ({ c, items: products.filter((p) => (p.category_id ?? "") === c.id && (!t || `${p.name} ${p.description}`.toLowerCase().includes(t))) }))
    .filter((g) => g.items.length);

  const left = (p: PublicProduct) => (p.stock === null || p.stock === undefined ? Infinity : p.stock);
  const onPlus = (p: PublicProduct) => {
    if (!open || qtyOf(p.id) >= left(p)) return;
    if (p.groups.length) setPicking(p);
    else add({ productId: p.id, name: p.name, unit: p.price, qty: 1, options: [], notes: "" });
  };

  const theme = readTheme(store.theme);
  return (
    <div className="store" data-layout={theme.layout} data-header={theme.header} data-corners={theme.corners} data-add={theme.addStyle} style={addVars(theme) as React.CSSProperties}>
      <div className="cover" style={store.cover_url ? { backgroundImage: `url("${store.cover_url}")` } : undefined} />
      <div className="wrap">
        <div className="head">
          <div className="logo"><Pic src={store.logo_url} label={store.name} /></div>
          <div style={{ minWidth: 0, flex: 1 }}><h1>{store.name}</h1>{store.open_text && <p className={`eta ${open ? "eta-open" : ""}`}><svg className="clock" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> {store.open_text}</p>}</div>
        </div>
        <div className="meta">
          <b className={open ? "st-open" : "st-closed"}><i className="dot" aria-hidden="true" />{open ? "Aberto" : "Fechado agora"}</b>
          {store.info.map((i) => <span key={i}>{i}</span>)}
        </div>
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
              {items.map((p) => {
                const q = qtyOf(p.id);
                const simple = p.groups.length === 0;
                const out = left(p) <= 0;
                const few = left(p) > 0 && left(p) <= 5;
                return (
                  <div className="item" key={p.id}>
                    <div className="info"><h3>{p.name}</h3><p>{p.description}</p><span className="price">{simple ? "" : "a partir de "}{money(p.price)}</span>{out && <span className="stock out">Esgotado</span>}{few && <span className="stock few">Restam {left(p)}</span>}</div>
                    <div className="thumb"><Pic src={p.image_url} label={p.name} /></div>
                    {q > 0 && simple
                      ? <span className="qty"><button onClick={() => bump(lines.find((l) => l.productId === p.id)!.key, -1)} aria-label="Remover um">−</button><span>{q}</span><button disabled={q >= left(p)} onClick={() => bump(lines.find((l) => l.productId === p.id)!.key, 1)} aria-label="Adicionar um">+</button></span>
                      : <button className="add" disabled={!open || out} onClick={() => onPlus(p)} aria-label={`Adicionar ${p.name}`}>{q > 0 ? q : "+"}</button>}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
        {!groups.length && <p className="empty">{products.length ? "Nenhum item encontrado." : "Este cardápio ainda não tem produtos."}</p>}
      </div>

      {count > 0 && !cartOpen && !picking && (
        <div className="bar"><button onClick={() => setCartOpen(true)}><span>{count} {count === 1 ? "item" : "itens"}</span><span>Ver pedido</span><span>{money(subtotal)}</span></button></div>
      )}

      <Footer store={store} />

      {picking && <Picker product={picking} inCartQty={qtyOf(picking.id)} onClose={() => setPicking(null)} onAdd={(l) => { add(l); setPicking(null); }} />}
      {cartOpen && <Checkout slug={store.slug} store={store} zones={zones} lines={lines} subtotal={subtotal} bump={bump} onClose={() => setCartOpen(false)} onDone={(r) => { setDone(r); setLines([]); setCartOpen(false); }} />}
      {done && <Done store={store} result={done} onClose={() => setDone(null)} />}
    </div>
  );
}

function Picker({ product, inCartQty, onClose, onAdd }: { product: PublicProduct; inCartQty: number; onClose: () => void; onAdd: (l: Omit<Line, "key">) => void }) {
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const toggle = (g: PGroup, id: string) => setSel((s) => {
    const cur = s[g.id] ?? [];
    if (g.max === 1) return { ...s, [g.id]: cur[0] === id && g.min === 0 ? [] : [id] };
    return { ...s, [g.id]: cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < g.max ? [...cur, id] : cur };
  });
  const chosen = product.groups.flatMap((g) => g.options.filter((o) => (sel[g.id] ?? []).includes(o.id)));
  const valid = product.groups.every((g) => (sel[g.id]?.length ?? 0) >= g.min);
  const unit = product.price + chosen.reduce((s, o) => s + o.price, 0);
  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-label={product.name}>
        <h2>{product.name} <button className="x" onClick={onClose} aria-label="Fechar">✕</button></h2>
        {product.description && <p className="muted" style={{ marginTop: 0 }}>{product.description}</p>}
        {product.groups.map((g) => (
          <fieldset className="opt-group" key={g.id}>
            <legend>{g.name} <span className="muted">{g.min > 0 ? "obrigatório" : "opcional"}{g.max > 1 ? ` · até ${g.max}` : ""}</span></legend>
            {g.options.map((o) => {
              const on = (sel[g.id] ?? []).includes(o.id);
              return (
                <label className="opt" key={o.id}>
                  <input type={g.max === 1 ? "radio" : "checkbox"} name={g.id} checked={on} onChange={() => toggle(g, o.id)} />
                  <span>{o.name}</span><span className="muted">{o.price > 0 ? `+ ${money(o.price)}` : ""}</span>
                </label>
              );
            })}
          </fieldset>
        ))}
        <div className="field"><label htmlFor="pnotes">Observação</label><input id="pnotes" value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: sem cebola" /></div>
        <div className="row-btns" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <span className="qty"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Menos">−</button><span>{qty}</span><button onClick={() => setQty(Math.min(99, Math.max(1, (product.stock === null || product.stock === undefined ? 99 : product.stock) - inCartQty), qty + 1))} aria-label="Mais">+</button></span>
          <button className="btn" disabled={!valid} onClick={() => onAdd({ productId: product.id, name: product.name, unit, qty, options: chosen.map((o) => ({ id: o.id, name: o.name })), notes: notes.trim() })}>
            Adicionar {money(unit * qty)}
          </button>
        </div>
        {!valid && <p className="note">Escolha as opções obrigatórias para continuar.</p>}
      </div>
    </div>
  );
}

function Checkout({ slug, store, zones, lines, subtotal, bump, onClose, onDone }: {
  slug: string; store: PublicStore; zones: Zone[]; lines: Line[]; subtotal: number; bump: (k: string, d: number) => void; onClose: () => void;
  onDone: (r: PlaceResult & { ok: true; pendingAddress?: boolean }) => void;
}) {
  const [showAddr, setShowAddr] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", address: "", zone: "", pay: SHOW_PAY ? (store.payments[0] ?? "") : "", change: "", notes: "", coupon: "" });
  const [type, setType] = useState<"delivery" | "pickup">(store.service_types.includes("delivery") ? "delivery" : "pickup");
  const [disc, setDisc] = useState<{ code: string; amount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s) setF((x) => ({ ...x, name: s.name ?? "", phone: s.phone ?? "", address: s.address ?? "" })); if (s?.address) setShowAddr(true); } catch { /* sem armazenamento */ } }, []);

  const zone = zones.find((z) => z.id === f.zone);
  const fee = type === "delivery" ? (zones.length > 0 && f.address.trim() ? zone?.fee ?? 0 : Number(store.delivery_fee ?? 0)) : 0;
  const discount = disc?.amount ?? 0;
  const total = Math.max(0, subtotal + fee - discount);
  const belowMin = subtotal < store.min_order;
  const cash = /dinheiro/i.test(f.pay);

  async function applyCoupon() {
    setCouponMsg("");
    const r = await quoteCoupon(slug, f.coupon, subtotal);
    if (r.valid && r.discount !== undefined) { setDisc({ code: f.coupon.trim().toUpperCase(), amount: r.discount }); setCouponMsg(`Cupom aplicado: −${money(r.discount)}`); }
    else { setDisc(null); setCouponMsg(r.reason ?? "Cupom inválido."); }
  }
  async function submit() {
    setErr("");
    if (f.name.trim().length < 2) return setErr("Digite o seu nome.");
    if (f.phone.replace(/\D/g, "").length < 10) return setErr("Digite seu WhatsApp com DDD.");
    const hasAddr = f.address.trim().length > 0;
    if (type === "delivery" && hasAddr && f.address.trim().length < 5) return setErr("Digite o endereço completo ou deixe em branco para combinar pelo WhatsApp.");
    if (type === "delivery" && hasAddr && zones.length && !f.zone) return setErr("Escolha o seu bairro.");
    setBusy(true);
    try { localStorage.setItem(KEY, JSON.stringify({ name: f.name, phone: f.phone, address: f.address })); } catch { /* sem armazenamento */ }
    const r = await placeOrder(slug, {
      service_type: type, customer_name: f.name, customer_phone: f.phone, address: f.address, zone_id: f.zone, payment_method: f.pay,
      change_for: cash ? f.change.replace(",", ".") : "", notes: f.notes, coupon_code: disc?.code ?? "",
      items: lines.map((l) => ({ product_id: l.productId, qty: l.qty, notes: l.notes, options: l.options.map((o) => o.id) })),
    });
    setBusy(false);
    if (r.ok) onDone({ ...r, pendingAddress: type === "delivery" && !hasAddr }); else setErr(r.error);
  }

  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-label="Seu pedido">
        <h2>Seu pedido <button className="x" onClick={onClose} aria-label="Fechar">✕</button></h2>
        {lines.map((l) => (
          <div className="line" key={l.key}>
            <div className="n">{l.name}<small>{[...l.options.map((o) => o.name), l.notes && `Obs.: ${l.notes}`].filter(Boolean).join(" · ")}</small><small>{money(l.unit)} cada</small></div>
            <span className="qty"><button onClick={() => bump(l.key, -1)} aria-label="Remover um">−</button><span>{l.qty}</span><button onClick={() => bump(l.key, 1)} aria-label="Adicionar um">+</button></span>
          </div>
        ))}

        <div className="field" style={{ marginTop: 14 }}><label>Como quer receber</label>
          <div className="seg">
            {store.service_types.includes("delivery") && <button type="button" aria-pressed={type === "delivery"} onClick={() => setType("delivery")}>Entrega</button>}
            {store.service_types.includes("pickup") && <button type="button" aria-pressed={type === "pickup"} onClick={() => setType("pickup")}>Retirada</button>}
          </div></div>
        <div className="field"><label htmlFor="cname">Seu nome</label><input id="cname" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="field"><label htmlFor="cphone">WhatsApp (com DDD)</label><input id="cphone" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="(18) 99999-9999" /></div>
        {type === "delivery" && (
          <>
            {showAddr && zones.length > 0 && <div className="field"><label htmlFor="czone">Bairro</label>
              <select id="czone" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })}><option value="">Escolha seu bairro</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name} · {money(z.fee)}</option>)}</select></div>}
            {showAddr ? (
              <div className="field"><label htmlFor="addr">Endereço completo</label>
                <input id="addr" autoComplete="street-address" placeholder="Rua, número, complemento" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} autoFocus />
                <button type="button" className="addr-link" onClick={() => { setShowAddr(false); setF((x) => ({ ...x, address: "" })); }}>Remover endereço</button></div>
            ) : (
              <div className="field">
                <button type="button" className="addr-add" onClick={() => setShowAddr(true)}><span aria-hidden="true">+</span> Adicionar endereço</button>
                <small className="muted">Sem endereço? Tudo bem: o pedido vai com seu nome e WhatsApp e a entrega é combinada por lá.</small>
              </div>
            )}
          </>
        )}
        {SHOW_PAY && store.payments.length > 0 && <div className="field"><label htmlFor="pay">Pagamento</label>
          <select id="pay" value={f.pay} onChange={(e) => setF({ ...f, pay: e.target.value })}>{store.payments.map((p) => <option key={p}>{p}</option>)}</select></div>}
        {cash && <div className="field"><label htmlFor="change">Troco para quanto? (opcional)</label><input id="change" inputMode="decimal" value={f.change} onChange={(e) => setF({ ...f, change: e.target.value })} placeholder="Ex.: 100" /></div>}
        {SHOW_PAY && <div className="field"><label htmlFor="obs">Observações do pedido</label><textarea id="obs" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>}
        <div className="field"><label htmlFor="coupon">Cupom de desconto</label>
          <div className="inline"><input id="coupon" style={{ flex: 1 }} value={f.coupon} onChange={(e) => setF({ ...f, coupon: e.target.value })} /><button type="button" className="btn ghost" onClick={applyCoupon}>Aplicar</button></div>
          {couponMsg && <span className={disc ? "ok" : "err"} role="status">{couponMsg}</span>}</div>

        <div className="sum"><span>Subtotal</span><span>{money(subtotal)}</span></div>
        {type === "delivery" && <div className="sum"><span>Entrega</span><span>{zones.length > 0 && f.address.trim() && !zone ? "—" : fee > 0 ? money(fee) : "Grátis"}</span></div>}
        {discount > 0 && <div className="sum"><span>Desconto</span><span>−{money(discount)}</span></div>}
        <div className="total"><span>Total</span><span>{money(total)}</span></div>
        {belowMin && <p className="err">Pedido mínimo: {money(store.min_order)}.</p>}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="send" disabled={busy || belowMin} onClick={submit}>{busy ? "Enviando…" : "Enviar pedido"}</button>
      </div>
    </div>
  );
}

function Done({ store, result, onClose }: { store: PublicStore; result: PlaceResult & { ok: true; pendingAddress?: boolean }; onClose: () => void }) {
  const msg = `Olá! Acabei de fazer o pedido #${result.number} (${money(result.total)}) pelo cardápio digital.${result.pendingAddress ? " Quero combinar o endereço de entrega por aqui." : ""}`;
  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-label="Pedido enviado" style={{ textAlign: "center" }}>
        <h2 style={{ justifyContent: "center" }}>Pedido #{result.number} enviado</h2>
        <p className="muted">Total {money(result.total)}. A loja já recebeu o seu pedido e vai confirmar pelo WhatsApp.</p>
        {store.whatsapp && <a className="send" style={{ display: "block", textDecoration: "none" }} href={`https://wa.me/${store.whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener">Falar com a loja no WhatsApp</a>}
        <button className="btn ghost" style={{ marginTop: 10, width: "100%" }} onClick={onClose}>Voltar ao cardápio</button>
      </div>
    </div>
  );
}

function Footer({ store }: { store: PublicStore }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState(""), [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [err, setErr] = useState("");
  async function send() {
    setErr(""); setState("busy");
    const r = await reportStore(store.slug, msg, contact);
    if (r.ok) { setState("sent"); setMsg(""); } else { setState("idle"); setErr(r.error ?? "Erro."); }
  }
  return (
    <footer className="foot">
      <a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Início de {store.name}</a>
      <button type="button" className="rep" onClick={() => { setOpen(true); setState("idle"); }}>Reportar algo</button>
      <a className="create" href="https://menu.getspoor.tech/entrar" target="_blank" rel="noopener">Feito com Spoor Menu · crie o seu cardápio</a>
      {open && (
        <div className="sheet" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="panel" role="dialog" aria-label="Reportar algo">
            <h2>Reportar algo <button className="x" onClick={() => setOpen(false)} aria-label="Fechar">✕</button></h2>
            {state === "sent" ? <p className="muted">Recebemos o seu aviso. Obrigado!</p> : (
              <>
                <div className="field"><label htmlFor="rmsg">O que aconteceu?</label><textarea id="rmsg" rows={4} maxLength={600} value={msg} onChange={(e) => setMsg(e.target.value)} /></div>
                <div className="field"><label htmlFor="rct">Seu contato (opcional)</label><input id="rct" maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} /></div>
                {err && <p className="err" role="alert">{err}</p>}
                <button className="send" disabled={state === "busy"} onClick={send}>{state === "busy" ? "Enviando…" : "Enviar"}</button>
              </>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}
