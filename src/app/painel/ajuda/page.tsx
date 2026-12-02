import Link from "next/link";
import { requireStore } from "@/lib/store";

const topics: { title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    title: "Primeiros passos",
    items: [
      { q: "Como deixo meu cardápio pronto?", a: <>Siga esta ordem: em <Link href="/painel/configuracoes">Configurações</Link> preencha nome, WhatsApp, logo e capa. Em <Link href="/painel/cardapio">Cardápio</Link> crie as categorias e depois os produtos com foto e preço. Por fim, use o botão <b>Ver cardápio</b> no menu para conferir como o cliente enxerga.</> },
      { q: "Qual é o link do meu cardápio?", a: <>É o endereço da sua loja, no formato <b>nome.getspoor.tech</b>. Você escolhe o nome em Configurações. Divulgue esse link no Instagram, no WhatsApp e onde seus clientes estiverem.</> },
      { q: "Quais tamanhos de imagem devo usar?", a: <>Logo quadrada de 400×400 px, capa em faixa larga de 1200×400 px (proporção 3:1) e foto de produto quadrada de 800×800 px. Fotos de outros formatos são cortadas para caber, sem esticar.</> },
    ],
  },
  {
    title: "Cardápio e produtos",
    items: [
      { q: "Como tiro um produto do ar sem apagar?", a: <>Em Cardápio, use a chavinha ao lado do produto. Desligada, ele some para o cliente e continua guardado com foto e preço. Ligue de novo quando voltar.</> },
      { q: "Para que servem as opções dos produtos?", a: <>Para tamanhos, adicionais e variações. Crie um grupo (por exemplo, “Tamanho”, mínimo 1 e máximo 1), adicione as opções com o valor extra de cada uma e ligue o grupo ao produto.</> },
    ],
  },
  {
    title: "Pedidos e entrega",
    items: [
      { q: "Como recebo os pedidos?", a: <>O cliente monta o pedido no cardápio e ele chega no seu WhatsApp. Também aparece em <Link href="/painel">Pedidos</Link>, onde você muda a etapa: pendente, em preparo, a caminho e finalizado. A lista atualiza sozinha.</> },
      { q: "Como cobro a entrega?", a: <>Em Configurações defina a <b>taxa de entrega</b> única. Se preferir cobrar por região, cadastre bairros com a taxa de cada um: o cliente que informar endereço escolhe o bairro. Deixe 0 para entrega grátis ou a combinar.</> },
      { q: "O cliente precisa informar o endereço?", a: <>Não. O endereço fica atrás do botão “Adicionar endereço”. Sem ele, o pedido segue com nome e WhatsApp e vocês combinam a entrega pela conversa. O cliente fica salvo em <Link href="/painel/clientes">Clientes</Link> do mesmo jeito.</> },
      { q: "Como defino horário e pedido mínimo?", a: <>Tudo em Configurações. Deixe os horários em branco para ficar sempre aberto. Desmarque “Receber pedidos agora” para pausar na hora. O horário segue Brasília.</> },
    ],
  },
  {
    title: "Vendas e clientes",
    items: [
      { q: "Como crio um cupom de desconto?", a: <>Em <Link href="/painel/cupons">Cupons</Link>: escolha o código, o tipo (porcentagem ou valor fixo), o pedido mínimo e, se quiser, um limite de usos. O cliente digita o código no fechamento do pedido.</> },
      { q: "Onde vejo meus resultados?", a: <>Em <Link href="/painel/relatorios">Relatórios</Link>: quantidade de pedidos, vendas totais, ticket médio e vendas por dia nos últimos 7, 30 ou 90 dias.</> },
    ],
  },
  {
    title: "Aparência, domínio e conta",
    items: [
      { q: "Posso mudar o visual da minha loja?", a: <>Sim, em <Link href="/painel/aparencia">Aparência</Link>: layout dos produtos, fonte dos títulos, modo claro ou escuro, cor de destaque, formato do botão de adicionar e cantos. A prévia mostra o resultado antes de salvar. O painel tem a própria cor, separada da loja.</> },
      { q: "Posso usar meu próprio domínio?", a: <>Pode. Em Configurações, na seção “Domínio próprio”, digite o endereço e siga as instruções de DNS que aparecem. Depois clique em verificar. O HTTPS é ativado sozinho.</> },
      { q: "Esqueci ou quero trocar a senha.", a: <>Para trocar, vá em <Link href="/painel/conta">Conta e suporte</Link>. Se esqueceu, use “Esqueci minha senha” na tela de entrada e siga o link enviado ao seu e-mail.</> },
    ],
  },
  {
    title: "Precisa de ajuda?",
    items: [
      { q: "Encontrei um problema ou tenho uma dúvida.", a: <>Conte o que aconteceu em <Link href="/painel/conta">Conta e suporte → Reportar um problema</Link>. A equipe recebe o aviso. Se for sobre o plano ou o vencimento, fale com o suporte por ali também.</> },
    ],
  },
];

export default async function Ajuda() {
  await requireStore();
  return (
    <>
      <h1>Ajuda</h1>
      <p className="muted">Respostas rápidas para usar o painel. Toque em uma pergunta para abrir.</p>
      {topics.map((t) => (
        <section key={t.title} style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 16, margin: "0 0 10px" }}>{t.title}</h2>
          <div className="faq">
            {t.items.map((i) => (
              <details key={i.q}><summary>{i.q}</summary><p>{i.a}</p></details>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
