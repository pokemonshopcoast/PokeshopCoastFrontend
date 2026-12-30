/**
 * /tienda?… sin función de Vercel
 * ===============================
 * Una página que lee los parámetros de la URL en el servidor no se puede guardar. Acá la
 * CDN traduce cada URL a una página guardada; la dirección que ve el cliente no cambia.
 *
 *   /tienda?category=slabs&page=2   → /tienda/c/slabs/2    (las que indexa Google)
 *   /tienda?page=2                  → /tienda/c/todo/2
 *   /tienda?search=…, ?set=…, etc.  → /tienda/c/filtros    (una sola página: el navegador
 *                                      le pide los resultados al backend)
 *   /outlet?page=2                  → /outlet/2
 *
 * Lo importa next.config.mjs: nada de alias "@/" ni React. tests/unit/shopRoutes.test.js
 * controla que coincida con CATEGORIES y PRODUCT_FILTER_KEYS (domain/catalog.js).
 */
export const ALL_PRODUCTS = 'todo';
export const CATEGORY_SLUGS = ['singles', 'slabs', 'sellados', 'accesorios', 'lotes'];
/** Los filtros que no son categoría ni página: con cualquiera, la lista la arma el navegador. */
export const BROWSER_FILTERS = [
  'search', 'set', 'condition', 'rarity', 'artist', 'sealed_type', 'certification_entity', 'language',
  'min_price', 'max_price', 'in_stock', 'has_discount', 'outlet', 'ordering',
];

const query = (key, value) => ({ type: 'query', key, value });
const CATEGORY = query('category', `(?<category>${CATEGORY_SLUGS.join('|')})`);
const PAGE = query('page', '(?<page>[1-9]\\d{0,4})');

/** En orden: gana la primera que coincide. */
export const SHOP_REWRITES = [
  ...BROWSER_FILTERS.map((key) => ({ source: '/tienda', has: [query(key, '.+')], destination: '/tienda/c/filtros' })),
  { source: '/tienda', has: [CATEGORY, PAGE], destination: '/tienda/c/:category/:page' },
  { source: '/tienda', has: [CATEGORY], destination: '/tienda/c/:category/1' },
  // Una categoría que no existe: el navegador muestra "sin resultados" con las salidas.
  { source: '/tienda', has: [query('category', '.+')], destination: '/tienda/c/filtros' },
  { source: '/tienda', has: [PAGE], destination: `/tienda/c/${ALL_PRODUCTS}/:page` },
  { source: '/outlet', has: [PAGE], destination: '/outlet/:page' },
];
