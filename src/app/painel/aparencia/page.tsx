import { requireStore } from "@/lib/store";
import { FONT_KEYS, fontsHref, readTheme } from "@/lib/theme";
import { PanelForm } from "./panel-form";
import { ThemeForm } from "./theme-form";

export default async function Aparencia() {
  const { store } = await requireStore();
  return (
    <>
      <link rel="stylesheet" href={fontsHref(FONT_KEYS) ?? ""} precedence="default" />
      <h1>Aparência</h1>
      <p className="muted">São dois visuais separados: o da loja, que o cliente vê, e o do painel, que só você vê.</p>
      <h2 style={{ marginTop: 24 }}>Sua loja <span className="muted" style={{ fontSize: 14, fontWeight: 400 }}>· o que o cliente vê</span></h2>
      <section className="card"><ThemeForm initial={readTheme(store.theme)} name={store.name} /></section>
      <h2 style={{ marginTop: 32 }}>Seu painel <span className="muted" style={{ fontSize: 14, fontWeight: 400 }}>· só você vê</span></h2>
      <section className="card"><PanelForm panel={readTheme(store.theme).panel} bg={readTheme(store.theme).panelBg} /></section>
    </>
  );
}
