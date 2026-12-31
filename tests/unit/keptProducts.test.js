import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetProductList, loadKeptProduct, saveProductList } from '@/services/cache/keptProducts';

const ROW = { path: '/tienda/charizard', lastmod: '2026-12-30T10:00:00Z', price: '900.00', list_price: '1000.00' };
const PRODUCT = { slug: 'charizard', final_price: '900.00', price_ars: '1000.00' };

describe('datos de las fichas entre publicaciones', () => {
  let build = 0;
  const publish = (env = {}) => {
    forgetProductList();
    vi.stubEnv('DATA_VERSION', `test-${process.pid}-${(build += 1)}`);
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    vi.stubEnv('KEEP_PRODUCT_DATA', '1');
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  };
  const versionFor = async (row = ROW) => {
    await saveProductList([row]);
    const load = vi.fn().mockResolvedValue({ ...PRODUCT, final_price: row.price, price_ars: row.list_price });
    await loadKeptProduct('charizard', load);
    return load.mock.calls.map(([version]) => version);
  };
  beforeEach(() => publish());
  afterEach(() => vi.unstubAllEnvs());

  it('apagado (sin la variable) o fuera del build: igual que siempre', async () => {
    publish({ KEEP_PRODUCT_DATA: '' });
    expect(await versionFor()).toEqual([undefined]);
    publish({ NEXT_PHASE: '' });
    expect(await versionFor()).toEqual([undefined]);
  });

  it('dos publicaciones sin cambios usan la misma clave', async () => {
    const [first] = await versionFor();
    publish();
    expect(await versionFor()).toEqual([first]);
    expect(first).toBeTruthy();
  });

  it.each([
    ['el producto cambió', { ...ROW, lastmod: '2026-12-30T11:00:00Z' }],
    ['subió el dólar (cambia el precio y no la fecha)', { ...ROW, price: '950.00', list_price: '1055.00' }],
    ['cambió solo el precio de lista', { ...ROW, list_price: '1200.00' }],
  ])('%s: la clave es otra', async (_, row) => {
    const [before] = await versionFor();
    publish();
    expect(await versionFor(row)).not.toEqual([before]);
  });

  it('cambiar el valor de la variable descarta todo', async () => {
    const [before] = await versionFor();
    publish({ KEEP_PRODUCT_DATA: '2' });
    expect(await versionFor()).not.toEqual([before]);
  });

  it('si lo guardado trae otro precio que la lista, se pide de nuevo', async () => {
    await saveProductList([ROW]);
    const load = vi.fn().mockResolvedValueOnce({ ...PRODUCT, final_price: '700.00' }).mockResolvedValueOnce(PRODUCT);
    expect(await loadKeptProduct('charizard', load)).toEqual(PRODUCT);
    expect(load.mock.calls[1]).toEqual([]);
  });

  it('sin la lista, con un backend que no manda el precio o con un producto que no está: dato nuevo', async () => {
    const load = vi.fn().mockResolvedValue(PRODUCT);
    await loadKeptProduct('charizard', load);
    publish();
    await saveProductList([{ path: ROW.path, lastmod: ROW.lastmod }]);
    await loadKeptProduct('charizard', load);
    await loadKeptProduct('constructor', load);
    expect(load.mock.calls).toEqual([[], [], []]);
  });

  it('un producto que ya no existe sigue siendo null', async () => {
    await saveProductList([ROW]);
    expect(await loadKeptProduct('charizard', vi.fn().mockResolvedValue(null))).toBeNull();
  });
});
