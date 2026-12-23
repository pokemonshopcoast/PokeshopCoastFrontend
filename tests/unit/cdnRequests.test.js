import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ATTRIBUTES, LANGUAGES, traitBadgesOf } from '@/domain/productTraits';
import nextConfig from '../../next.config.mjs';

const css = readFileSync(resolve('src/app/sprites.css'), 'utf8');
const sources = readdirSync(resolve('src'), { recursive: true })
  .filter((file) => /\.(jsx?|css)$/.test(file))
  .map((file) => [file, readFileSync(join(resolve('src'), file), 'utf8')]);

describe('pedidos al CDN (Vercel Hobby pausa el sitio si se pasa)', () => {
  it('cada bandera e insignia tiene su dibujo adentro del CSS', () => {
    const everyTrait = Object.fromEntries(ATTRIBUTES.map(([field]) => [field, true]));
    const names = [
      ...Object.values(LANGUAGES).map((l) => l.flag),
      ...traitBadgesOf({ ...everyTrait, finish: 'Reverse Holofoil' }).map((b) => b.icon),
      ...traitBadgesOf({ finish: '1st Edition' }).map((b) => b.icon),
      'logo',
    ];
    for (const name of names) expect(css, name).toMatch(new RegExp(`\\.sprite--${name} \\{[^}]*url\\("data:image/`));
  });

  it('banderas, insignias y bicho no vuelven a /public', () => {
    for (const dir of ['flags', 'insignias', 'bot']) expect(existsSync(resolve('public', dir)), dir).toBe(false);
    for (const [file, text] of sources) expect(text, file).not.toMatch(/['"`(]\/(flags|insignias|bot)\//);
  });

  it('no se usa el optimizador de imágenes de Vercel', () => {
    expect(nextConfig.images.unoptimized).toBe(true);
  });
});
