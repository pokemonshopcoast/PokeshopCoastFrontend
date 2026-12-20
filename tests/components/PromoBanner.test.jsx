import { describe, expect, it, beforeEach, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const { default: PromoBanner, PROMO_KEY } = await import('@/components/layout/PromoBanner');
const { framingStyle } = await import('@/domain/framing');

const BANNER = { id: 'abc', image: 'https://cdn.x/venusaur.webp', eyebrow: 'Hasta el domingo', title: 'Llegó Venusaur', text: '10% off', button_label: 'Ver ofertas', button_url: '/tienda' };

describe('banner de promo', () => {
  beforeEach(() => {
    window.localStorage.clear();
    pathname = '/';
    vi.useFakeTimers();
  });

  const show = (banner = BANNER) => {
    render(<PromoBanner banner={banner} />);
    act(() => vi.advanceTimersByTime(3500));
  };

  it('aparece con la imagen, los textos y el botón', () => {
    show();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Llegó Venusaur')).toBeTruthy();
    expect(screen.getByText('Hasta el domingo')).toBeTruthy();
    expect(screen.getByText('Ver ofertas').getAttribute('href')).toBe('/tienda');
  });

  it('la X lo cierra y no vuelve ese día', () => {
    show();
    fireEvent.click(screen.getByLabelText('Cerrar'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(JSON.parse(window.localStorage.getItem(PROMO_KEY)).id).toBe('abc');
  });

  it('cerrado, no vuelve; un banner nuevo sí aparece', () => {
    window.localStorage.setItem(PROMO_KEY, JSON.stringify({ id: 'abc', at: Date.now() }));
    show();
    expect(screen.queryByRole('dialog')).toBeNull();
    show({ ...BANNER, id: 'nuevo' });
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('apagado en el admin o en el checkout, no aparece', () => {
    show(null);
    expect(screen.queryByRole('dialog')).toBeNull();
    pathname = '/checkout';
    show();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('solo imagen: sin textos ni botón', () => {
    show({ id: 'x', image: 'https://cdn.x/a.webp' });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('aplica el encuadre del admin: celular y compu por separado', () => {
    show({ ...BANNER, framing: { mobile: { x: 50, y: 12.5, zoom: 1.6 }, desktop: { x: 30, y: 70, zoom: 1.2 } } });
    const media = document.querySelector('.promo-banner__media');
    expect(media.style.getPropertyValue('--pb-my')).toBe('12.5%');
    expect(media.style.getPropertyValue('--pb-mz')).toBe('1.6');
    expect(media.style.getPropertyValue('--pb-dx')).toBe('30%');
    expect(media.style.getPropertyValue('--pb-dz')).toBe('1.2');
  });

  it('sin encuadre o con valores rotos, centrada y sin zoom', () => {
    expect(framingStyle(undefined)).toMatchObject({ '--pb-mx': '50%', '--pb-my': '50%', '--pb-mz': 1, '--pb-dz': 1 });
    expect(framingStyle({ mobile: { x: 'x', y: 400, zoom: 99 } })).toMatchObject({ '--pb-mx': '50%', '--pb-my': '100%', '--pb-mz': 3 });
  });
});
