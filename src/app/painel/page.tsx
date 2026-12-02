import Link from "next/link";
import { requireStore } from "@/lib/store";
import { dateTime, money, phoneFmt } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { setOrderPaid, setOrderStatus } from "./actions";
import AutoRefresh from "./auto-refresh";

const TABS: { id: OrderStatus; label: string }[] = [
  { id: "pending", label: "Pendentes" }, { id: "preparing", label: "Em preparo" }, { id: "out", label: "A caminho / pronto" },
  { id: "done", label: "Finalizados" }, { id: "rejected", label: "Rejeitados" },
];
const LABEL: Record<OrderStatus, string> = { pending: "Pendente", preparing: "Em preparo", out: "A caminho / pronto", done: "Finalizado", rejected: "Rejeitado" };

function waLink(o: Order, storeName: string) {
  const phone = o.customer_phone.length <= 11 ? `55${o.customer_phone}` : o.customer_phone;
  const msg: Record<OrderStatus, string> = {
    pending: `Olá, ${o.customer_name}! Recebemos seu pedido #${o.number} na ${storeName}.`,
    preparing: `Olá, ${o.customer_name}! Seu pedido #${o.number} foi aceito e já está em preparo.`,
    out: o.service_type === "delivery" ? `Olá, ${o.customer_name}! Seu pedido #${o.number} saiu para entrega.` : `Olá, ${o.customer_name}! Seu pedido #${o.number} está pronto para retirada.`,
    done: `Obrigado pelo pedido #${o.number}, ${o.customer_name}! Volte sempre.`,
    rejected: `Olá, ${o.customer_name}. Não conseguimos atender o pedido #${o.number}. Pedimos desculpas.`,
  };
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg[o.status])}`;
}

function StatusBtn({ id, status, children, kind = "" }: { id: string; status: OrderStatus; children: React.ReactNode; kind?: string }) {
  return <form action={setOrderStatus}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={status} /><button className={`btn sm ${kind}`}>{children}</button></form>;
}

export default async function Pedidos({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { sb, store } = await requireStore();
  const sp = await searchParams;
  const current = (TABS.find((t) => t.id === sp.status)?.id ?? "pending") as OrderStatus;
  const since = new Date(Date.now() - 14 * 86400_000).toISOString();
  const { data } = await sb.from("orders").select("*, order_items(*)").eq("store_id", store.id).gte("created_at", since).order("created_at", { ascending: false }).limit(300);
  const orders = (data ?? []) as Order[];
  const count = (s: OrderStatus) => orders.filter((o) => o.status === s).length;
  const shown = orders.filter((o) => o.status === current);

  return (
    <div className="page">
      <AutoRefresh pending={count("pending")} />
      <h1>Pedidos</h1>
      {!store.accepting_orders && <p className="err">Sua loja está com os pedidos pausados. Reative em Configurações.</p>}
      <div className="tabs-row">
        {TABS.map((t) => (
          <Link key={t.id} className="chip" href={`/painel?status=${t.id}`} aria-current={t.id === current}>{t.label} <b>{count(t.id)}</b></Link>
        ))}
      </div>
      {!shown.length && <p className="empty">Nenhum pedido em “{LABEL[current]}”. Os pedidos dos últimos 14 dias aparecem aqui e a lista atualiza sozinha.</p>}
      {shown.map((o) => (
        <article className="order" key={o.id}>
          <div className="order-head">
            <h3>#{o.number} · {o.customer_name}</h3>
            <div className="row-btns">
              <span className={`badge ${o.status}`}>{LABEL[o.status]}</span>
              <span className={`badge ${o.paid ? "paid" : "unpaid"}`}>{o.paid ? "Pago" : "Não pago"}</span>
            </div>
          </div>
          <div className="muted">{dateTime(o.created_at)} · {phoneFmt(o.customer_phone)} · {o.service_type === "delivery" ? "Entrega" : "Retirada"}</div>
          {o.service_type === "delivery" && <div>{o.address || "Endereço a combinar pelo WhatsApp"}{o.zone_name ? ` · ${o.zone_name}` : ""}</div>}
          <ul>
            {o.order_items.map((i) => (
              <li key={i.id}>{i.qty}x {i.name} <span className="muted">· {money(i.unit_price * i.qty)}</span>
                {i.options.length > 0 && <small>{i.options.map((x) => x.name).join(", ")}</small>}
                {i.notes && <small>Obs.: {i.notes}</small>}
              </li>
            ))}
          </ul>
          {o.notes && <div className="muted">Obs. do pedido: {o.notes}</div>}
          <div className="muted">
            Pagamento: {o.payment_method || "—"}{o.change_for ? ` · troco para ${money(o.change_for)}` : ""} · Subtotal {money(o.subtotal)}
            {o.delivery_fee > 0 ? ` · Entrega ${money(o.delivery_fee)}` : ""}{o.discount > 0 ? ` · Desconto −${money(o.discount)}${o.coupon_code ? ` (${o.coupon_code})` : ""}` : ""}
          </div>
          <strong>Total {money(o.total)}</strong>
          <div className="row-btns">
            {o.status === "pending" && <><StatusBtn id={o.id} status="preparing" kind="ok">Aceitar</StatusBtn><StatusBtn id={o.id} status="rejected" kind="danger">Rejeitar</StatusBtn></>}
            {o.status === "preparing" && <><StatusBtn id={o.id} status="out">{o.service_type === "delivery" ? "Saiu para entrega" : "Pronto para retirada"}</StatusBtn><StatusBtn id={o.id} status="done" kind="ghost">Finalizar</StatusBtn></>}
            {o.status === "out" && <StatusBtn id={o.id} status="done" kind="ok">Finalizar</StatusBtn>}
            {(o.status === "done" || o.status === "rejected") && <StatusBtn id={o.id} status="pending" kind="ghost">Reabrir</StatusBtn>}
            <form action={setOrderPaid}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="paid" value={o.paid ? "0" : "1"} /><button className="btn sm ghost">{o.paid ? "Marcar não pago" : "Marcar pago"}</button></form>
            <a className="btn sm ghost" href={waLink(o, store.name)} target="_blank" rel="noopener">Avisar cliente</a>
          </div>
        </article>
      ))}
    </div>
  );
}
