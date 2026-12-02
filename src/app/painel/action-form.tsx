"use client";
import { useActionState, useEffect, useRef } from "react";
import type { Result } from "./actions";

/** Formulário com mensagem de erro/sucesso e botão com estado de carregamento. */
export function ActionForm({ action, submit, reset = false, className, children }: {
  action: (prev: Result, form: FormData) => Promise<Result>; submit: string; reset?: boolean; className?: string; children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && reset) ref.current?.reset(); }, [state, reset]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      <button className="btn" disabled={pending}>{pending ? "Salvando…" : submit}</button>
    </form>
  );
}
