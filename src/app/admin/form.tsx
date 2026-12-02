"use client";
import { useActionState, useEffect, useRef } from "react";
import type { R } from "./actions";

export function AForm({ action, submit, reset = false, className, children }: {
  action: (p: R, f: FormData) => Promise<R>; submit: string; reset?: boolean; className?: string; children: React.ReactNode;
}) {
  const [s, a, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (s?.ok && reset) ref.current?.reset(); }, [s, reset]);
  return (
    <form ref={ref} action={a} className={className}>
      {children}
      {s?.error && <p className="err" role="alert">{s.error}</p>}
      {s?.ok && <p className="ok" role="status">{s.ok}</p>}
      <button className="btn" disabled={pending}>{pending ? "Salvando…" : submit}</button>
    </form>
  );
}
