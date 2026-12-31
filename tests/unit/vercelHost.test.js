import { expect, it } from 'vitest';
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match';
import { matchHas } from 'next/dist/shared/lib/router/utils/prepare-destination';
import nextConfig from '../../next.config.mjs';

const redirects = await nextConfig.redirects();
const rule = redirects.find((r) => r.has?.[0].type === 'host');
const applies = (host, path) => Boolean(getPathMatch(rule.source, { strict: true })(path) && matchHas({ headers: { host } }, {}, rule.has));

it('la dirección .vercel.app manda al dominio', () => {
  for (const path of ['/', '/tienda', '/tienda/charizard', '/sitemap.xml']) expect(applies('pokeshop-coast-frontend.vercel.app', path), path).toBe(true);
  expect(rule).toMatchObject({ destination: 'https://www.pokeshopcoast.com.ar/:path', permanent: true });
});

it('no toca el aviso del backend, los previews ni el dominio', () => {
  expect(applies('pokeshop-coast-frontend.vercel.app', '/api/revalidar')).toBe(false);
  for (const host of ['www.pokeshopcoast.com.ar', 'pokeshopcoast.com.ar', 'pokeshop-coast-frontend-git-prueba-x.vercel.app', 'pokeshop-coast-frontend-abc123.vercel.app', 'localhost:3000']) {
    expect(applies(host, '/tienda'), host).toBe(false);
  }
});
