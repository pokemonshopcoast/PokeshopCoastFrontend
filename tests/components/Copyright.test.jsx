import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { copyrightYear } from '@/config/site';
import Footer from '@/components/layout/Footer';
import CopyrightYear from '@/components/layout/CopyrightYear';

afterEach(() => vi.useRealTimers());

it('es 2027 hasta que pase ese año, y cambia a la medianoche de Argentina', () => {
  expect(copyrightYear(new Date('2026-12-30T12:00:00Z'))).toBe(2027);
  expect(copyrightYear(new Date('2027-08-01T12:00:00Z'))).toBe(2027);
  expect(copyrightYear(new Date('2028-01-01T02:59:00Z'))).toBe(2027);
  expect(copyrightYear(new Date('2028-01-01T03:00:00Z'))).toBe(2028);
});

it('el pie lo muestra', () => {
  vi.useFakeTimers({ now: new Date('2026-12-30T12:00:00Z') });
  const { container } = render(<Footer year={2027} />);
  expect(container).toHaveTextContent('© 2027 PokeShop Coast. Todos los derechos reservados.');
});

it('una página guardada el año pasado hidrata sin diferencias y se corrige sola', () => {
  vi.useFakeTimers({ now: new Date('2028-01-05T12:00:00Z') });
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const container = document.createElement('div');
  container.innerHTML = renderToString(<CopyrightYear initial={2027} />);
  expect(container).toHaveTextContent('2027');
  render(<CopyrightYear initial={2027} />, { container, hydrate: true });
  expect(container).toHaveTextContent('2028');
  expect(error).not.toHaveBeenCalled();
});
