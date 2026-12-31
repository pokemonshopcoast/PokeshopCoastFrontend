import { toQuery } from '../http/httpClient';
import { pageData } from '../http/pageData';
import { LIFE, productTag } from '@/config/cacheTags';

/**
 * SEO contra Django (apps/seo):
 *   getSitemapIndex() → { sections: { products: nPáginas, … }, page_size, lastmod }
 *   getSitemapSection(section, page) → [{ path, lastmod, images?, … }]
 *   resolveRedirect(path) → '/tienda/slug-nuevo' | null   (slugs renombrados)
 *
 * La lista del sitemap no se guarda aparte (pesa 1,5 MB y ocupa cupo de escrituras): lo que
 * queda guardado un día es el XML ya armado, en la CDN (seo/sitemap/response.js).
 */
export function createHttpSeoRepository(http) {
  const sitemap = { cache: 'no-store' };

  return {
    getSitemapIndex: () => http.get('/seo/sitemap/', sitemap),
    getSitemapSection: async (section, page = 1) => {
      const data = await http.get(`/seo/sitemap/${encodeURIComponent(section)}/${toQuery({ page })}`, sitemap);
      return Array.isArray(data?.results) ? data.results : [];
    },
    // Nunca rompe: si el backend falla, la página sigue siendo un 404 normal.
    resolveRedirect: async (path) => {
      try {
        const data = await http.get(`/seo/resolve/${toQuery({ path })}`, pageData(LIFE.product, productTag(path.split('/').pop())));
        return typeof data?.to === 'string' && data.to.startsWith('/') ? data.to : null;
      } catch (error) {
        // Se cayó el backend: que el 404 no quede guardado un mes.
        // Se importa recién acá: es código de servidor y este archivo también va al navegador.
        if (error?.status !== 404) await (await import('@/services/cache/pageLife')).shortenPageLife();
        return null;
      }
    },
  };
}

/** Para tests y modo mocks: sitemap vacío, sin redirecciones. */
export function createMockSeoRepository({ index = { sections: { products: 1 }, lastmod: null }, sections = {}, redirects = {} } = {}) {
  return {
    getSitemapIndex: async () => index,
    getSitemapSection: async (section, page = 1) => sections[`${section}-${page}`] || sections[section] || [],
    resolveRedirect: async (path) => redirects[path] || null,
  };
}
