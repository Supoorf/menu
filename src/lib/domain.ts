// Subdomínio por loja: nome.getspoor.tech -> /nome
export const ROOT_DOMAIN = process.env.ROOT_DOMAIN || "getspoor.tech";
export const RESERVED = new Set(["app", "www", "menu", "api", "admin", "mail", "smtp", "ftp", "painel", "entrar", "sair", "static", "assets", "cdn", "dev", "staging", "test", "suporte", "ajuda", "blog", "status", "contas"]);

/** Endereço do painel de gastos: contas.getspoor.tech abre /admin/gastos. */
export function isContasHost(host: string | null): boolean {
  return (host ?? "").toLowerCase().split(":")[0] === `contas.${ROOT_DOMAIN}`;
}

export function subdomainOf(host: string | null): string | null {
  const h = (host ?? "").toLowerCase().split(":")[0];
  if (!h.endsWith(`.${ROOT_DOMAIN}`)) return null;
  const sub = h.slice(0, -(ROOT_DOMAIN.length + 1));
  if (!/^[a-z0-9-]{2,40}$/.test(sub) || RESERVED.has(sub)) return null;
  return sub;
}

export const SERVER_IP = process.env.SERVER_IP || "189.24.39.166";
export const CNAME_TARGET = `lojas.${ROOT_DOMAIN}`;
export const DOMAIN_RE = /^([a-z0-9-]+\.)+[a-z]{2,}$/;

/** Domínio próprio (não é nosso): host sem porta, ou null. */
export function foreignHost(host: string | null): string | null {
  const h = (host ?? "").toLowerCase().split(":")[0];
  if (!h || h === "localhost" || h === ROOT_DOMAIN || h.endsWith(`.${ROOT_DOMAIN}`) || !DOMAIN_RE.test(h)) return null;
  return h;
}
