import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const getSuggestions = vi.fn();
vi.mock('@/services/container', () => ({ getServices: () => ({ catalog: { getSuggestions } }) }));
vi.mock('@/components/home/ProductRail', () => ({ default: ({ products }) => <p>relacionados: {products.map((p) => p.name).join()}</p> }));
vi.mock('@/components/product/CompleteYourOrder', () => ({ default: ({ products }) => <p>accesorios: {products.map((p) => p.name).join()}</p> }));

const { Complements, RelatedProducts } = await import('@/components/product/ProductSuggestions');
const show = (slug) => render(<><Complements id={1} slug={slug} category="singles" /><RelatedProducts id={1} slug={slug} category="singles" /></>);

describe('sugerencias de la ficha', () => {
  beforeEach(() => {
    getSuggestions.mockReset();
  });

  it('las dos vidrieras salen de un solo pedido', async () => {
    getSuggestions.mockResolvedValue({ related: [{ name: 'Mew' }], complete: [{ name: 'Folios' }] });
    show('charizard');
    expect(await screen.findByText('relacionados: Mew')).toBeInTheDocument();
    expect(screen.getByText('accesorios: Folios')).toBeInTheDocument();
    expect(getSuggestions).toHaveBeenCalledTimes(1);
    expect(getSuggestions).toHaveBeenCalledWith({ id: 1, slug: 'charizard', category: 'singles' });
  });

  it('si falla, no rompe la ficha', async () => {
    getSuggestions.mockRejectedValue(new Error('caído'));
    show('pikachu');
    await waitFor(() => expect(screen.getByText('relacionados:')).toBeInTheDocument());
  });
});
