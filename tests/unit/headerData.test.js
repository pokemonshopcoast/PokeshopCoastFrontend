import { describe, expect, it, vi } from 'vitest';
import { createHeaderLoader } from '@/services/site/headerData';

const catalogWith = (products) => ({
  getFeatured: vi.fn(async () => products),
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
    expect(a.popular).toHaveLength(4);
    await load(catalog);
    expect(catalog.getFeatured).toHaveBeenCalledTimes(1);
    time = 1001;
    await load(catalog);
    expect(catalog.getFeatured).toHaveBeenCalledTimes(2);
  });

  it('si el backend no respondió, no guarda el menú sin fotos', async () => {
    const load = createHeaderLoader();
    const empty = catalogWith([]);
    expect((await load(empty)).popular).toEqual([]);
    const ok = catalogWith(PRODUCTS);
    expect((await load(ok)).popular).toHaveLength(4);
  });
});
