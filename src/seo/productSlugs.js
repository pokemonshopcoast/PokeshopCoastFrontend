/**
 * Slugs de todas las fichas, del mismo listado que usa el sitemap. Nunca rompe: si algo
 * falla devuelve [] (las fichas se arman en su primera visita).
 * @param {(rows: object[]) => Promise<void>} [onRows] recibe las filas completas
 */
export async function listProductSlugs(seo, onRows = async () => {}) {
  try {
    const index = await seo.getSitemapIndex();
    const pages = Math.max(1, Number(index?.sections?.products) || 1);
    const rows = await Promise.all(Array.from({ length: pages }, (_, i) => seo.getSitemapSection('products', i + 1)));
    await onRows(rows.flat());
    const slugs = rows.flat().map((row) => /^\/tienda\/([^/?#]+)$/.exec(row.path || '')?.[1]).filter(Boolean);
    return [...new Set(slugs)].map(decodeURIComponent);
  } catch (error) {
    console.error('[build] no se pudo listar los productos:', error?.message || error);
    return [];
  }
}
