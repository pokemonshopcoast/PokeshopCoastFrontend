import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('@/components/home/HeroSnow', () => ({ default: () => null }));
vi.mock('@/components/ui/Link', () => ({ default: ({ children, ...props }) => <a {...props}>{children}</a> }));

const { default: ParallaxHero } = await import('@/components/home/ParallaxHero');
const { HOME_HEROES, withOwnerPhoto } = await import('@/config/home');

describe('Hero principal con la foto del admin', () => {
  it('sin foto cargada queda el hero original', () => {
    expect(withOwnerPhoto(HOME_HEROES.main, null)).toBe(HOME_HEROES.main);
  });

  it('cambia solo la imagen y aplica el encuadre', () => {
    window.matchMedia = vi.fn(() => ({ matches: true }));
    const hero = withOwnerPhoto(HOME_HEROES.main, {
      image: 'https://cdn.x/home.webp',
      framing: { mobile: { x: 20, y: 30, zoom: 1.5 }, desktop: { x: 70, y: 50, zoom: 1 } },
    });
    const { container } = render(<ParallaxHero {...hero} priority titleAs="h1" />);
    const section = container.querySelector('section');
    expect(section).toHaveClass('hero--photo');
    expect(section.style.getPropertyValue('--pb-mx')).toBe('20%');
    expect(section.style.getPropertyValue('--pb-mz')).toBe('1.5');
    expect(section.style.getPropertyValue('--pb-dx')).toBe('70%');
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.x/home.webp');
    expect(container.querySelector('h1')).toHaveTextContent(HOME_HEROES.main.title);
  });
});
