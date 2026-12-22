import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIFE, TAG_ALL, TAG_CATALOG } from '@/config/cacheTags';
import { createHttpCatalogRepository } from '@/services/catalog/catalogRepository.http';
import { createHttpOrderRepository } from '@/services/orders/orderRepository.http';
import { listProductSlugs } from '@/seo/productSlugs';

const PUBLIC_PAGES = ['page.js', 'tienda/page.js', 'tienda/[slug]/page.js', 'tienda/c/[category]/[page]/page.js', 'tienda/c/filtros/page.js', 'outlet/page.js', 'outlet/[page]/page.js'];
const source = (file) => readFileSync(resolve('src/app', file), 'utf8');

afterEach(() => vi.unstubAllGlobals());

/** Las opciones con las que el servidor pide cada dato. */
const optionsOf = async (call) => {
  vi.stubGlobal('window', undefined);
  const get = vi.fn(async () => ({ results: [] }));
  await call(get);
  return get.mock.calls[0][1];
};

describe('las páginas públicas se guardan (cada visita dinámica gasta CPU de Vercel)', () => {
  it.each(PUBLIC_PAGES)('%s no lee la URL, cookies ni headers', (file) => {
    expect(source(file)).not.toMatch(/force-dynamic|searchParams|next\/headers|no-store/);
  });

  it('la duración de la página coincide con la de sus datos', () => {
    const revalidate = (file) => Number(/export const revalidate = (\d+);/.exec(source(file))[1]);
    expect(revalidate('tienda/[slug]/page.js')).toBe(LIFE.product);
    expect(revalidate('tienda/c/[category]/[page]/page.js')).toBe(LIFE.deepListing);
    for (const file of ['page.js', 'tienda/page.js', 'outlet/page.js']) expect(revalidate(file)).toBe(LIFE.listing);
  });

  it('cada dato lleva su etiqueta y ninguno acorta la vida de las fichas', async () => {
    const catalog = (fn) => optionsOf((get) => fn(createHttpCatalogRepository({ get })));
    expect((await catalog((r) => r.getProduct('mew'))).next).toEqual({ revalidate: LIFE.product, tags: ['producto-mew'] });
    expect((await catalog((r) => r.listProducts({ page: 1 }))).next).toEqual({ revalidate: LIFE.listing, tags: [TAG_CATALOG] });
    expect((await catalog((r) => r.listProducts({ page: 2 }))).next).toEqual({ revalidate: LIFE.deepListing, tags: [] });
    expect((await catalog((r) => r.listMenuProducts({}))).next).toEqual({ revalidate: LIFE.product, tags: [] });
    expect((await optionsOf((get) => createHttpOrderRepository({ get }).getPaymentConfig())).next).toEqual({ revalidate: LIFE.product, tags: [TAG_ALL] });
  });
});

describe('fichas que se arman en el build', () => {
  it('junta todas las páginas del listado, sin repetir', async () => {
    const seo = {
      getSitemapIndex: async () => ({ sections: { products: 2 } }),
      getSitemapSection: async (_, page) => (page === 1 ? [{ path: '/tienda/a' }, { path: '/otra/x' }] : [{ path: '/tienda/b' }, { path: '/tienda/a' }]),
    };
    expect(await listProductSlugs(seo)).toEqual(['a', 'b']);
  });

  it('sin backend no rompe el build', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await listProductSlugs({ getSitemapIndex: async () => { throw new Error('caído'); } })).toEqual([]);
  });
});

describe('404 y redirecciones de verdad', () => {
  it('no hay loading.js por encima de la ficha: Next contestaría 200', () => {
    for (const dir of ['', 'tienda', 'tienda/[slug]', 'tienda/c']) expect(existsSync(resolve('src/app', dir, 'loading.js')), dir).toBe(false);
  });
});
