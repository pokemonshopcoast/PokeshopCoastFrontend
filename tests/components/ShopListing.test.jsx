import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';

let query = '';
let pathname = '/';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(query),
}));

const { createServices, setServicesForTesting } = await import('@/services/container');
const { MOCK_PRODUCTS } = await import('@/mocks/data/products');
const { default: FilteredShop } = await import('@/components/shop/FilteredShop');
const { default: ListingResults } = await import('@/components/shop/ListingResults');
const { default: SiteGate } = await import('@/components/layout/SiteGate');

const base = createServices({ useMocks: true, supabase: null });
const mockServices = (overrides) => setServicesForTesting({ ...base, ...overrides });
const listing = (items, filters = { page: 1 }) => ({ items, total: items.length, page: filters.page, totalPages: 1, filters });
const [first, second] = MOCK_PRODUCTS;
const linksTo = (product) => document.querySelectorAll(`a[href="/tienda/${product.slug}"]`).length;

beforeEach(() => mockServices({}));
afterEach(() => setServicesForTesting(null));

describe('<FilteredShop />', () => {
  it('le pide al backend lo que dice la URL y lo muestra', async () => {
    query = 'search=mew&page=2';
    const getProductPage = vi.fn(async (filters) => listing([first], filters));
    mockServices({ catalog: { ...base.catalog, getProductPage } });
    render(<FilteredShop />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('“mew”');
    await act(async () => {});
    expect(getProductPage).toHaveBeenCalledWith({ search: 'mew', page: 2 });
    expect(screen.getByText('1 producto')).toBeInTheDocument();
    expect(linksTo(first)).toBeGreaterThan(0);
  });

  it('si el backend falla queda el esqueleto y reintenta solo', async () => {
    vi.useFakeTimers();
    query = 'search=mew';
    const getProductPage = vi.fn().mockRejectedValueOnce(new Error('caído')).mockResolvedValue(listing([first]));
    mockServices({ catalog: { ...base.catalog, getProductPage } });
    render(<FilteredShop />);
    await act(async () => {});
    expect(linksTo(first)).toBe(0);
    await act(async () => vi.advanceTimersByTime(2000));
    expect(linksTo(first)).toBeGreaterThan(0);
    vi.useRealTimers();
  });
});

describe('<ListingResults />', () => {
  it('refresh: muestra lo guardado y lo cambia por la lista de hoy', async () => {
    mockServices({ catalog: { ...base.catalog, getProductPage: async () => listing([second], { page: 2 }) } });
    render(<ListingResults listing={listing([first], { page: 2 })} refresh basePath="/tienda" />);
    expect(linksTo(first)).toBeGreaterThan(0);
    await act(async () => {});
    expect(linksTo(first)).toBe(0);
    expect(linksTo(second)).toBeGreaterThan(0);
  });

  it('refresh con el backend caído: queda lo guardado', async () => {
    mockServices({ catalog: { ...base.catalog, getProductPage: async () => { throw new Error('caído'); } } });
    render(<ListingResults listing={listing([first], { page: 2 })} refresh basePath="/tienda" />);
    await act(async () => {});
    expect(linksTo(first)).toBeGreaterThan(0);
  });
});

describe('<SiteGate /> sobre una página guardada', () => {
  const gate = (config, initial) => {
    mockServices({ engagement: { ...base.engagement, getSiteConfig: async () => config } });
    return render(<SiteGate initial={initial} />);
  };
  const CLOSED = { maintenance_title: 'Volvemos pronto', maintenance_message: 'x' };

  it('guardada cerrada: tapa desde el principio y se destapa si ya reabrió', async () => {
    gate({ is_active: true }, CLOSED);
    expect(screen.getByText('Volvemos pronto')).toBeInTheDocument();
    await act(async () => {});
    expect(screen.queryByText('Volvemos pronto')).not.toBeInTheDocument();
  });

  it('guardada abierta: tapa si la tienda se cerró', async () => {
    gate({ is_active: false, ...CLOSED }, null);
    expect(screen.queryByText('Volvemos pronto')).not.toBeInTheDocument();
    await act(async () => {});
    expect(screen.getByText('Volvemos pronto')).toBeInTheDocument();
  });

  it('los links de los mails se ven aunque esté cerrada', async () => {
    pathname = '/desuscribirse';
    gate({ is_active: false, ...CLOSED }, CLOSED);
    await act(async () => {});
    expect(screen.queryByText('Volvemos pronto')).not.toBeInTheDocument();
    pathname = '/';
  });
});
