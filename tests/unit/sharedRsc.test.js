import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config.mjs';
import { INFO_PATHS, LISTING_PATHS } from '@/config/cdnPaths';
import { shareRscRequest, skipSharedCopyOnce } from '@/services/http/sharedRsc';

const ORIGIN = 'https://tienda.test';
const share = (path, headers = {}, init = {}) =>
  shareRscRequest(new URL(path, ORIGIN), { headers: { rsc: '1', 'next-router-state-tree': 'desde-home', 'next-url': '/', ...headers }, ...init }, ORIGIN);

describe('clics internos que comparten la copia de la CDN', () => {
  it('la misma página pedida desde lugares distintos es el mismo pedido', () => {
    const a = share('/tienda/charizard?_rsc=abc');
    const b = share('/tienda/charizard?_rsc=xyz', { 'next-router-state-tree': 'desde-filtro' });
    expect(a[0].href).toBe(`${ORIGIN}/tienda/charizard?_rsc=pub`);
    expect(b[0].href).toBe(a[0].href);
    expect(a[1].headers).toEqual({ rsc: '1' });
    expect(b[1].headers).toEqual(a[1].headers);
  });

  it('conserva los filtros tal cual', () => {
    expect(share('/tienda?search=mew%20ex&page=2&_rsc=abc')[0].search).toBe('?search=mew%20ex&page=2&_rsc=pub');
  });

  it('no toca páginas por usuario, prefetch parcial, acciones ni otros dominios', () => {
    for (const path of ['/cuenta', '/checkout', '/carrito', '/contacto']) expect(share(path)).toBeNull();
    expect(share('/tienda', { 'next-router-prefetch': '1' })).toBeNull();
    expect(share('/tienda', {}, { method: 'POST' })).toBeNull();
    expect(shareRscRequest(new URL('https://api.test/tienda'), { headers: { rsc: '1', 'next-router-state-tree': 'x' } }, ORIGIN)).toBeNull();
    expect(shareRscRequest('/tienda', undefined, ORIGIN)).toBeNull();
  });

  it('un reintento por error saltea la copia guardada, una sola vez', () => {
    skipSharedCopyOnce();
    expect(share('/tienda')[0].search).toMatch(/^\?_rsc=r\d+$/);
    expect(share('/tienda')[0].search).toBe('?_rsc=pub');
  });

  it('solo comparte páginas que la CDN guarda', async () => {
    const sources = (await nextConfig.headers()).filter((r) => r.headers.some((h) => h.key === 'Vercel-CDN-Cache-Control')).map((r) => r.source);
    expect(sources).toEqual(expect.arrayContaining([...LISTING_PATHS, ...INFO_PATHS, '/tienda/:slug']));
  });
});
