"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** No celular: botão ≡ no canto abre o menu. No computador: sempre aberto na lateral. */
export default function SideMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <button type="button" className="burger" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span /><span /><span />
      </button>
      <div className="side-menu" data-open={open}>{children}</div>
    </>
  );
}
