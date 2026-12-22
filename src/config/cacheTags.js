/**
 * Páginas guardadas (ISR) y cómo se renuevan
 * ==========================================
 * Las páginas públicas se arman una vez y quedan guardadas en Vercel: una visita no
 * ejecuta ninguna función. Cada una lleva las etiquetas de los datos que usa, y
 * /api/revalidar borra solo las que el backend avisa que cambiaron.
 *
 * La duración es la red de seguridad por si un aviso se pierde. No bajarla sin
 * mirar el consumo: son ~5.000 fichas y cada una se visita menos de una vez por día,
 * así que con 24 h casi toda visita volvería a armar la página.
 * Precio, stock y mantenimiento se corrigen en vivo en el navegador (useLiveProduct, SiteGate).
 *
 * OJO: una página dura lo que su dato MÁS corto. Un solo fetch con `revalidate: 300`
 * en el layout vuelve a armar todas las páginas cada 5 minutos.
 */
export const TAG_ALL = 'publico';
export const TAG_CATALOG = 'catalogo';
export const productTag = (slug) => `producto-${slug}`;

const DAY = 60 * 60 * 24;
export const LIFE = Object.freeze({ listing: DAY, deepListing: 7 * DAY, product: 30 * DAY });

// Mismo límite que apps/core/storefront.py.
const MAX_PRODUCTS = 300;
const SLUG = /^[a-z0-9_-]{1,200}$/i;

/** Pedido del backend → etiquetas a borrar. */
export function tagsFor({ products, catalog, all } = {}) {
  const slugs = [...new Set((Array.isArray(products) ? products : []).filter((s) => typeof s === 'string' && SLUG.test(s)))];
  // Muchos productos juntos: sale más barato borrar todo de una.
  if (all === true || slugs.length > MAX_PRODUCTS) return [TAG_ALL];
  return [...(catalog === true ? [TAG_CATALOG] : []), ...slugs.map(productTag)];
}
