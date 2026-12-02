import Link from "next/link";

export default function Home() {
  return (
    <main className="center">
      <div className="card" style={{ textAlign: "center" }}>
        <h1 style={{ fontFamily: "var(--font-display)", marginTop: 0 }}>Cardápio Digital</h1>
        <p style={{ color: "var(--muted)" }}>Monte o cardápio da sua loja, compartilhe o link e receba os pedidos pelo WhatsApp.</p>
        <Link className="btn" href="/entrar">Criar meu cardápio</Link>
      </div>
    </main>
  );
}
