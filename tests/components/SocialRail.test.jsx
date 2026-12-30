import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import SocialRail from '@/components/layout/SocialRail';

const box = (el, left, top, width, height) => {
  el.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height });
};
const wait = (ms) => act(async () => vi.advanceTimersByTime(ms));
const scroll = async () => {
  await act(async () => window.dispatchEvent(new Event('scroll')));
  await wait(50);
};
const rail = () => document.querySelector('.social-rail');

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  // El panel: 41 px de ancho, de 300 a 500 px de alto.
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(41);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(400);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const setup = async () => {
  render(<><button type="button">Agregar</button><footer><div className="container-site" style={{ paddingLeft: '16px' }} /></footer><SocialRail /></>);
  const button = screen.getByText('Agregar');
  const footer = document.querySelector('footer');
  const place = ({ buttonLeft = 100, footerTop = 2000, footerLeft = 0 } = {}) => {
    box(button, buttonLeft, 350, 80, 40);
    box(footer, 0, footerTop, 390, 600);
    box(footer.firstChild, footerLeft, footerTop, 390, 600);
  };
  place();
  await wait(5000);
  await wait(800);
  return place;
};

it('entra, se corre al llegar al pie y vuelve cuando se sube', async () => {
  const place = await setup();
  expect(rail()).toHaveClass('is-visible');
  place({ footerTop: 450 });
  await scroll();
  expect(rail()).not.toHaveClass('is-visible');
  expect(rail()).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByLabelText(/^Instagram/)).toHaveAttribute('tabindex', '-1');
  place();
  await scroll();
  expect(rail()).not.toHaveClass('is-visible'); // espera un momento: no parpadea
  await wait(800);
  expect(rail()).toHaveClass('is-visible');
});

it('no tapa botones', async () => {
  const place = await setup();
  place({ buttonLeft: 16 });
  await scroll();
  expect(rail()).not.toHaveClass('is-visible');
});

it('si el margen alcanza (compu), se queda también en el pie', async () => {
  const place = await setup();
  place({ footerTop: 300, footerLeft: 30 });
  await scroll();
  expect(rail()).toHaveClass('is-visible');
});

it('con el foco adentro no se esconde', async () => {
  const place = await setup();
  act(() => screen.getByLabelText(/^Instagram/).focus());
  place({ footerTop: 450 });
  await scroll();
  expect(rail()).toHaveClass('is-visible');
});
