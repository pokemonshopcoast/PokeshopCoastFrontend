import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

let query = '';
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/tienda',
  useSearchParams: () => new URLSearchParams(query),
}));

const { createServices, setServicesForTesting } = await import('@/services/container');
const { createCatalogService } = await import('@/services/catalog/catalogService');
const { default: ShopFilters } = await import('@/components/shop/ShopFilters');

const ARTISTS = [
  ...['Akira Komayama', 'Atsuko Nishida', 'Aya Kusube', 'Hitoshi Ariga', 'Kagemaru Himeno', 'Ken Sugimori', 'Kouki Saitou', 'Masakazu Fukuda'].map((name, i) => ({
    name, slug: name.toLowerCase().replaceAll(' ', '-'), count: i + 1,
  })),
  { name: 'Mitsuhiro Arita', slug: 'mitsuhiro-arita', count: 12 },
  { name: 'Zoé Núñez', slug: 'zoe-nunez', count: 1 },
];
const base = createServices({ useMocks: true, supabase: null });
const show = async (facets) => {
  // Por el servicio de verdad: es el que deja pasar (o no) cada lista de opciones.
  const catalog = createCatalogService({ getFacets: async () => facets });
  setServicesForTesting({ ...base, catalog });
  render(<ShopFilters />);
  await act(async () => {});
};
const pushed = () => new URL(push.mock.calls.at(-1)[0], 'https://t.test').searchParams;

beforeEach(() => push.mockClear());
afterEach(() => setServicesForTesting(null));

describe('filtro por artista', () => {
  it('lista los primeros con su cantidad y busca en el resto sin tildes ni mayúsculas', async () => {
    query = '';
    await show({ artists: ARTISTS });
    await userEvent.click(screen.getByRole('button', { name: 'Artista' }));
    expect(screen.getAllByRole('checkbox')).toHaveLength(8);
    await userEvent.type(screen.getByRole('textbox', { name: 'Buscar artista' }), 'NUNEZ');
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(within(screen.getByRole('checkbox')).getByText('1')).toBeInTheDocument();
    await userEvent.clear(screen.getByRole('textbox'));
    await userEvent.type(screen.getByRole('textbox'), 'nadie');
    expect(screen.getByText('No hay stock de ese artista.')).toBeInTheDocument();
  });

  it('suma otro artista sin perder los demás filtros y vuelve a la primera página', async () => {
    query = 'category=singles&rarity=Common&artist=ken-sugimori&page=3';
    await show({ artists: ARTISTS });
    await userEvent.click(screen.getByRole('button', { name: /^Artista/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /Aya Kusube/ }));
    expect(Object.fromEntries(pushed())).toEqual({ category: 'singles', rarity: 'Common', artist: 'ken-sugimori,aya-kusube' });
  });

  it('el elegido queda como etiqueta que se puede quitar, aunque ya no tenga stock', async () => {
    query = 'artist=mitsuhiro-arita,tomokazu-komiya';
    await show({ artists: ARTISTS });
    expect(screen.getByRole('button', { name: 'Quitar filtro Tomokazu Komiya' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtro Mitsuhiro Arita' }));
    expect(pushed().get('artist')).toBe('tomokazu-komiya');
  });

  it('sin artistas para lo que se está viendo, no aparece', async () => {
    query = 'category=accesorios';
    await show({ artists: [] });
    expect(screen.queryByRole('button', { name: 'Artista' })).not.toBeInTheDocument();
  });
});

it('tipos de sellado: se habilitan los que tienen stock', async () => {
  query = 'category=sellados';
  await show({ sealed_types: [{ value: 'etb', name: 'Elite trainer box', count: 4 }] });
  expect(screen.getByRole('button', { name: /Elite trainer box/ })).toBeEnabled();
  expect(screen.getByRole('button', { name: /UPC/ })).toBeDisabled();
});
