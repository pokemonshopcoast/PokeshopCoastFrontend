import { isCdnPath } from '@/config/cdnPaths';

/**
 * Clics internos que comparten la copia de la CDN
 * ===============================================
 * Al navegar, Next pide la página con el header `next-router-state-tree` (en qué
 * página estaba el visitante) y un `_rsc` calculado con eso. La CDN guarda una
 * copia por cada combinación: la misma ficha abierta desde la home, desde un filtro
 * o desde otra ficha eran copias distintas, y casi todo clic gastaba una función.
 *
 * En las páginas públicas se manda el pedido sin ese header y con un `_rsc` fijo: el
 * servidor contesta la página completa (igual que con una página estática) y sirve
 * para todos. El router de Next lo soporta: conserva el layout que ya está montado.
 * El resto (cuenta, checkout, server actions, prefetch parcial) no se toca.
 */
const STATE_TREE = 'next-router-state-tree';
const PARTIAL = ['next-router-prefetch', 'next-router-segment-prefetch', 'next-hmr-refresh', 'next-action'];
const SHARED_KEY = 'pub';

let skipCacheOnce = false;

/** El próximo pedido saltea la copia: la guardada puede ser justo la que falló (KeepLoading). */
export function skipSharedCopyOnce() {
  skipCacheOnce = true;
}

/** [url, init] para el fetch, o null si el pedido va tal cual. */
export function shareRscRequest(input, init, origin) {
  // Next siempre lo llama con un URL y los headers en un objeto plano.
  if (!(input instanceof URL) || input.origin !== origin) return null;
  const headers = init?.headers;
  if (!headers || headers.rsc !== '1' || !headers[STATE_TREE]) return null;
  if ((init.method && init.method !== 'GET') || PARTIAL.some((name) => headers[name])) return null;
  if (!isCdnPath(input.pathname)) return null;

  const key = skipCacheOnce ? `r${Date.now()}` : SHARED_KEY;
  skipCacheOnce = false;
  const url = new URL(input);
  // A mano y no con searchParams: reescribiría los %20 de los filtros.
  const pairs = url.search.slice(1).split('&').filter((pair) => pair && !/^_rsc(=|$)/.test(pair));
  url.search = `?${[...pairs, `_rsc=${key}`].join('&')}`;
  const { [STATE_TREE]: _tree, 'next-url': _nextUrl, ...rest } = headers;
  return [url, { ...init, headers: rest }];
}

export function installSharedRsc(target = window) {
  const original = target.fetch.bind(target);
  target.fetch = (input, init) => {
    const shared = shareRscRequest(input, init, target.location.origin);
    return shared ? original(...shared) : original(input, init);
  };
}
