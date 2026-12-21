import { describe, expect, it } from 'vitest';
import { unstable_doesMiddlewareMatch as matches } from 'next/experimental/testing/server';
import nextConfig from '../../next.config.mjs';
import { config } from '@/middleware';
import { ALWAYS_OPEN_PATHS } from '@/config/alwaysOpen';
import { PREVIEW_COOKIE } from '@/config/previewCookie';
import { SITE_SECTIONS } from '@/seo/legacyRedirect';

const runs = (url, cookies) => matches({ config, nextConfig: {}, url, cookies });

describe('cuándo corre el middleware (cada vez es una función de Vercel)', () => {
  it('no corre en una visita común', () => {
    for (const url of ['/', '/tienda', '/tienda/charizard-ex', '/tienda?category=slabs', '/favicon.ico', '/api/revalidar']) {
      expect(runs(url), url).toBe(false);
    }
    for (const section of SITE_SECTIONS.filter((s) => !ALWAYS_OPEN_PATHS.includes(`/${s}`))) expect(runs(`/${section}`), section).toBe(false);
  });

  it('corre en las URLs de la tienda vieja y en las siempre abiertas', () => {
    for (const url of ['/productos/charizard', '/singles-pokemon-tcg/undaunted', '/tiendanube-vieja', ...ALWAYS_OPEN_PATHS]) {
      expect(runs(url), url).toBe(true);
    }
  });

  it('corre en todas las páginas con la cookie de vista previa', () => {
    for (const url of ['/', '/tienda', '/tienda/charizard-ex']) expect(runs(url, { [PREVIEW_COOKIE]: 'x' }), url).toBe(true);
  });
});
