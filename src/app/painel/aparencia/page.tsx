import { requireStore } from "@/lib/store";
import { readTheme } from "@/lib/theme";
import { ThemeForm } from "./theme-form";

export default async function Aparencia() {
  const { store } = await requireStore();
  return (
    <>
      <h1>Aparência</h1>
      <p className="muted">Escolha como o seu cardápio aparece para os clientes. A prévia abaixo mostra o resultado antes de salvar.</p>
      <section className="card"><ThemeForm initial={readTheme(store.theme)} name={store.name} /></section>
    </>
  );
}
