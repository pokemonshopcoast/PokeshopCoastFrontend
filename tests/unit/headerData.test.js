import { describe, expect, it, vi } from 'vitest';
import { createHeaderLoader } from '@/services/site/headerData';

const catalogWith = (products) => ({
  listMenuProducts: vi.fn(async () => ({ results: products })),
});
const PRODUCTS = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, name: `P${i}`, image_url: `/p${i}.webp` }));

describe('datos del header', () => {
  it('se arman una vez y se reutilizan hasta que vencen', async () => {
    let time = 0;
    const load = createHeaderLoader({ now: () => time, ttl: 1000 });
    const catalog = catalogWith(PRODUCTS);
    const [a, b] = await Promise.all([load(catalog), load(catalog)]);
    expect(a).toBe(b);
    expect(a.some((item) => item.blocks)).toBe(true);
    const calls = catalog.listMenuProducts.mock.calls.length;
    await load(catalog);
    expect(catalog.listMenuProducts).toHaveBeenCalledTimes(calls);
    time = 1001;
    await load(catalog);
    expect(catalog.listMenuProducts.mock.calls.length).toBeGreaterThan(calls);
  });

  it('si el backend no respondió, no guarda el menú sin fotos', async () => {
    const load = createHeaderLoader();
    const empty = catalogWith([]);
    const images = (menu) => menu.flatMap((item) => item.blocks || []).map((block) => block.image);
    expect(images(await load(empty)).every((image) => image === null)).toBe(true);
    expect(images(await load(catalogWith(PRODUCTS))).every(Boolean)).toBe(true);
  });
});
