// Subdomínio por loja: feijoada.getspoor.tech -> /feijoada
export const ROOT_DOMAIN = process.env.ROOT_DOMAIN || "getspoor.tech";
export const RESERVED = new Set(["app", "www", "menu", "api", "admin", "mail", "smtp", "ftp", "painel", "entrar", "sair", "static", "assets", "cdn", "dev", "staging", "test", "suporte", "ajuda", "blog", "status"]);

export function subdomainOf(host: string | null): string | null {
  const h = (host ?? "").toLowerCase().split(":")[0];
  if (!h.endsWith(`.${ROOT_DOMAIN}`)) return null;
  const sub = h.slice(0, -(ROOT_DOMAIN.length + 1));
  if (!/^[a-z0-9-]{2,40}$/.test(sub) || RESERVED.has(sub)) return null;
  return sub;
}
