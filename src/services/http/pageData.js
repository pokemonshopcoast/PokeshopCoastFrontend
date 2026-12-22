/**
 * Opciones de fetch de un dato que forma parte de una página guardada (config/cacheTags.js).
 * En el servidor queda guardado con sus etiquetas; en el navegador se pide siempre fresco.
 *
 * X-Data-Version (next.config.mjs) cambia en cada build y separa lo guardado: el cache del
 * build anterior no se entera de los avisos y dejaría datos viejos fijos en las fichas.
 */
export const pageData = (life, ...tags) =>
  typeof window === 'undefined' ? { next: { revalidate: life, tags }, headers: { 'X-Data-Version': process.env.DATA_VERSION || '' } } : { cache: 'no-store' };
