"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Atualiza a lista de pedidos sozinha e mostra quantos estão pendentes na aba do navegador. */
export default function AutoRefresh({ pending, seconds = 15 }: { pending: number; seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = pending > 0 ? `(${pending}) ${base}` : base;
    return () => { document.title = base; };
  }, [pending]);
  return null;
}
