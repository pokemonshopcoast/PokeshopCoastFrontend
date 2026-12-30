import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config.mjs';
import { CATEGORIES, PRODUCT_FILTER_KEYS } from '@/domain/catalog';
import { BROWSER_FILTERS, CATEGORY_SLUGS, SHOP_REWRITES } from '@/config/shopRoutes';

/** Lo mismo que hace Next con `has`: el valor entero tiene que coincidir y los grupos con nombre van al destino. */
const target = (path) => {
  const { pathname, searchParams } = new URL(path, 'https://t.test');
  for (const { source, has, destination } of SHOP_REWRITES) {
    const matches = has.map(({ key, value }) => new RegExp(`^${value}$`).exec(searchParams.get(key) || ''));
    if (source !== pathname || matches.some((m) => !m)) continue;
    const params = Object.assign({}, ...matches.map((m) => m.groups));
    return destination.replace(/:(\w+)/g, (_, name) => params[name]);
  }
  return null;
};

describe('/tienda?… se traduce a páginas guardadas', () => {
  it.each([
    ['/tienda', null],
    ['/tienda?category=slabs', '/tienda/c/slabs/1'],
    ['/tienda?category=slabs&page=3', '/tienda/c/slabs/3'],
    ['/tienda?page=12', '/tienda/c/todo/12'],
    ['/tienda?page=abc', null],
    ['/tienda?category=no-existe', '/tienda/c/filtros'],
    ['/tienda?category=accesorios&search=carpeta', '/tienda/c/filtros'],
    ['/tienda?ordering=-created_at', '/tienda/c/filtros'],
    ['/tienda?set=fossil-en&page=2', '/tienda/c/filtros'],
    ['/tienda?category=singles&artist=ken-sugimori', '/tienda/c/filtros'],
    ['/tienda?search=', null],
    ['/tienda?utm_source=ig', null],
    ['/tienda/charizard?page=2', null],
    ['/outlet?page=2', '/outlet/2'],
    ['/outlet', null],
  ])('%s → %s', (path, expected) => {
    expect(target(path)).toBe(expected);
  });

  it('Next las usa antes de buscar la página', async () => {
    expect(await nextConfig.rewrites()).toEqual({ beforeFiles: SHOP_REWRITES });
  });

  it('conoce todas las categorías y todos los filtros', () => {
    expect([...CATEGORY_SLUGS].sort()).toEqual(CATEGORIES.map((c) => c.slug).sort());
    expect([...BROWSER_FILTERS, 'category', 'page'].sort()).toEqual([...PRODUCT_FILTER_KEYS].sort());
  });
});
