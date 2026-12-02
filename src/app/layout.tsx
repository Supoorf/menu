import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Spoor Menu", description: "Crie o cardápio digital da sua loja e receba pedidos pelo WhatsApp." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Cinzel:wght@600&family=Inter:wght@400;500;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
