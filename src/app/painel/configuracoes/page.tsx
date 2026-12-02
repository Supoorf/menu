import { requireStore } from "@/lib/store";
import { DAYS, money } from "@/lib/format";
import type { Zone } from "@/lib/types";
import { ActionForm } from "../action-form";
import { CNAME_TARGET, SERVER_IP } from "@/lib/domain";
import { addZone, saveDomain, verifyDomain, deleteZone, saveStore } from "../actions";

export default async function Configuracoes() {
  const { sb, store } = await requireStore(true);
  const zones = store ? (((await sb.from("delivery_zones").select("*").eq("store_id", store.id).order("position")).data ?? []) as Zone[]) : [];
  return (
    <div className="page">
      <h1>Configurações</h1>
      {!store && <p className="muted">Comece pelos dados da sua loja. Depois você cadastra o cardápio.</p>}

      <section className="card">
        <h2>Dados da loja</h2>
        <ActionForm action={saveStore} submit="Salvar configurações">
          <div className="grid2">
            <div className="field"><label>Nome da loja<input name="name" defaultValue={store?.name ?? ""} required /></label></div>
            <div className="field"><label>Endereço da loja (nome.getspoor.tech)<input name="slug" defaultValue={store?.slug ?? ""} placeholder="minha-loja" required /></label></div>
            <div className="field"><label>WhatsApp (55 + DDD + número)<input name="whatsapp" inputMode="numeric" defaultValue={store?.whatsapp ?? ""} placeholder="5518999999999" /></label></div>
            <div className="field"><label>Instagram (sem @)<input name="instagram" defaultValue={store?.instagram ?? ""} /></label></div>
            <div className="field"><label>Logo <span className="muted">· quadrada, 400×400 px</span><input name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></label></div>
            <div className="field"><label>Capa <span className="muted">· faixa larga, 1200×400 px (3:1)</span><input name="cover" type="file" accept="image/jpeg,image/png,image/webp" /></label></div>
            <div className="field"><label>Pedido mínimo (R$)<input name="min_order" inputMode="decimal" defaultValue={store?.min_order ?? 0} /></label></div>
            <div className="field"><label>Taxa de entrega (R$) <span className="muted">· 0 = grátis ou a combinar</span><input name="delivery_fee" inputMode="decimal" defaultValue={Number(store?.delivery_fee ?? 0)} /></label></div>
            <div className="field"><label>Aviso no topo (ex.: Entrega 30–60 min)<input name="open_text" defaultValue={store?.open_text ?? ""} /></label></div>
          </div>
          <div className="field"><label>Informações (uma por linha: cidade, tempo de entrega…)<textarea name="info" rows={3} defaultValue={(store?.info ?? []).join("\n")} /></label></div>
          <div className="field"><label>Formas de pagamento (uma por linha)<textarea name="payments" rows={3} defaultValue={(store?.payments ?? ["Pix", "Cartão na entrega", "Dinheiro"]).join("\n")} /></label></div>
          <div className="checks">
            <label className="check"><input type="checkbox" name="svc_delivery" defaultChecked={store?.service_types.includes("delivery") ?? true} /> Faço entrega</label>
            <label className="check"><input type="checkbox" name="svc_pickup" defaultChecked={store?.service_types.includes("pickup") ?? true} /> Retirada no local</label>
            <label className="check"><input type="checkbox" name="accepting_orders" defaultChecked={store?.accepting_orders ?? true} /> Receber pedidos agora</label>
          </div>
          <h2 style={{ marginTop: 16 }}>Horário de funcionamento</h2>
          <p className="muted" style={{ marginTop: 0 }}>Deixe tudo em branco para ficar sempre aberto. Horário de Brasília.</p>
          <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
            {DAYS.map((d, i) => {
              const h = store?.hours?.[String(i)];
              return (
                <div className="hours" key={d}>
                  <span>{d}</span>
                  <input type="time" name={`h${i}_open`} defaultValue={h?.open ?? ""} aria-label={`${d}: abre`} />
                  <input type="time" name={`h${i}_close`} defaultValue={h?.close ?? ""} aria-label={`${d}: fecha`} />
                  <label className="check"><input type="checkbox" name={`h${i}_closed`} defaultChecked={!!store && store.hours && String(i) in store.hours && store.hours[String(i)] === null} /> Fechado</label>
                </div>
              );
            })}
          </div>
        </ActionForm>
      </section>

      {store && (
        <section className="card">
          <h2>Taxa de entrega por bairro</h2>
          <p className="muted" style={{ marginTop: 0 }}>Se você cadastrar bairros, o cliente escolhe o dele e a taxa entra no total. Sem bairros, vale a taxa única de entrega acima.</p>
          <ActionForm action={addZone} submit="Adicionar bairro" reset>
            <div className="inline">
              <div className="field" style={{ flex: 2 }}><input name="name" placeholder="Bairro" aria-label="Bairro" /></div>
              <div className="field"><input name="fee" inputMode="decimal" placeholder="Taxa (R$)" aria-label="Taxa" /></div>
            </div>
          </ActionForm>
          <div className="tagrow">
            {zones.map((z) => <form key={z.id} action={deleteZone} className="tag">{z.name} · {money(z.fee)}<input type="hidden" name="id" value={z.id} /><button aria-label={`Excluir ${z.name}`}>✕</button></form>)}
            {!zones.length && <span className="muted">Nenhum bairro cadastrado.</span>}
          </div>
        </section>
      )}
      {store && (
        <section className="card" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>Domínio próprio</h2>
          <p className="muted">Use o seu endereço, como <b>cardapio.minhaloja.com.br</b>, em vez de {store.slug}.getspoor.tech.</p>
          <ActionForm action={saveDomain} submit="Salvar domínio">
            <div className="field"><label htmlFor="dom">Domínio<input id="dom" name="domain" defaultValue={store.custom_domain ?? ""} placeholder="cardapio.minhaloja.com.br" /></label></div>
          </ActionForm>
          {store.custom_domain && (
            <div style={{ marginTop: 16 }}>
              <p>{store.domain_verified ? <b className="ok">Verificado e ativo</b> : <b>Aguardando apontamento do DNS</b>}</p>
              {!store.domain_verified && (
                <>
                  <p className="muted">No site onde você registrou o domínio, crie um destes registros:</p>
                  <table className="table">
                    <thead><tr><th>Tipo</th><th>Nome</th><th>Valor</th></tr></thead>
                    <tbody>
                      <tr><td>CNAME</td><td>{store.custom_domain.split(".").slice(0, -2).join(".") || "@"}</td><td>{CNAME_TARGET}</td></tr>
                      <tr><td>A (domínio raiz)</td><td>@</td><td>{SERVER_IP}</td></tr>
                    </tbody>
                  </table>
                  <p className="muted">Use o CNAME para subdomínios (como cardapio.minhaloja.com.br) e o A para o domínio raiz. Se usar Cloudflare, deixe o proxy desligado (nuvem cinza). Depois de criar, clique em Verificar.</p>
                  <ActionForm action={verifyDomain} submit="Verificar agora"><span /></ActionForm>
                </>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
