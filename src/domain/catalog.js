/** Contrato de filtros de la tienda: mismos query params que /products/ en Django. */

export const PAGE_SIZE = 12;

export const PRODUCT_FILTER_KEYS = [
  'search',
  'category',
  'condition',
  'set',
  'rarity',
  'artist',
  'sealed_type',
  'certification_entity',
  'language',
  'min_price',
  'max_price',
  'in_stock',
  'has_discount',
  'outlet',
  'ordering',
  'page',
];

export const ORDERING_OPTIONS = [
  { value: '', label: 'Destacados' },
  { value: '-created_at', label: 'Más nuevos' },
  { value: 'price_ars', label: 'Menor precio' },
  { value: '-price_ars', label: 'Mayor precio' },
];

export const CATEGORIES = [
  { slug: 'singles', name: 'Singles', blurb: 'Cartas sueltas, todos los estados' },
  { slug: 'slabs', name: 'Slabs', blurb: 'Certificadas PSA · CGC · BGS' },
  { slug: 'sellados', name: 'Sellados', blurb: 'Boosters, ETBs y cajas' },
  { slug: 'accesorios', name: 'Accesorios', blurb: 'Folios, sleeves y toploaders' },
  { slug: 'lotes', name: 'Lotes', blurb: 'Master sets y lotes completos' },
];

/**
 * Lo que solo tiene sentido dentro de una categoría. Los links del menú son
 * búsquedas dentro de una categoría (Accesorios → Carpetas = ?category=accesorios&search=carpeta):
 * si al cambiar de categoría quedaran pegados, «Slabs» mostraría slabs que digan
 * "carpeta" (ninguno). Orden, oferta y stock sí se mantienen.
 */
const CATEGORY_SCOPED_KEYS = ['search', 'set', 'rarity', 'artist', 'condition', 'language', 'sealed_type', 'certification_entity', 'min_price', 'max_price', 'page'];

/** Tipos de sellado (pedido del dueño), en su orden. El backend filtra con ?sealed_type=etb,upc. */
export const SEALED_TYPES = [
  { value: 'booster_box', label: 'Booster box' },
  { value: 'booster_pack', label: 'Booster pack' },
  { value: 'blister', label: 'Blister' },
  { value: 'etb', label: 'Elite trainer box' },
  { value: 'upc', label: 'UPC' },
];

/**
 * Query string al tocar un chip de categoría: elige `slug` (o lo saca si ya
 * estaba elegido) y limpia la búsqueda y los filtros de la categoría anterior.
 */
export function categoryChangeParams(current, slug) {
  const next = new URLSearchParams(current?.toString() || '');
  const turningOff = next.get('category') === slug;
  for (const key of CATEGORY_SCOPED_KEYS) next.delete(key);
  if (turningOff) next.delete('category');
  else next.set('category', slug);
  return next;
}

/**
 * Salidas para cuando un filtro no trae nada: ver toda la categoría sin la
 * búsqueda, o buscar lo mismo en todo el catálogo. Nunca una pantalla vacía sin salida.
 */
export function emptyResultLinks(filters = {}) {
  const links = [];
  const category = CATEGORIES.find((c) => c.slug === filters.category);
  const narrowed = Object.keys(filters).some((k) => !['category', 'ordering', 'page'].includes(k));
  if (category && narrowed) links.push({ label: `Ver todo ${category.name}`, href: `/tienda?category=${category.slug}` });
  if (filters.search && (category || Object.keys(filters).some((k) => !['search', 'ordering', 'page'].includes(k)))) {
    links.push({ label: `Buscar “${filters.search}” en todo el catálogo`, href: `/tienda?search=${encodeURIComponent(filters.search)}` });
  }
  if (!links.length && Object.keys(filters).some((k) => !['ordering', 'page'].includes(k))) {
    links.push({ label: 'Ver todo el catálogo', href: '/tienda' });
  }
  return links;
}

/** Filtros de selección múltiple: viajan separados por coma (?rarity=Rare,Holo%20Rare). */
export const MULTI_FILTER_KEYS = ['set', 'rarity', 'artist', 'condition', 'language', 'sealed_type'];

export const splitValues = (value) => String(value || '').split(',').map((v) => v.trim()).filter(Boolean);

/** Agrega o saca un valor de un filtro múltiple. Devuelve el string para la URL ('' = sin filtro). */
export function toggleValue(current, value) {
  const values = splitValues(current);
  const next = values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
  return next.join(',');
}

/** Normaliza searchParams (string | string[] | undefined) a un objeto plano y limpio. */
export function normalizeFilters(raw = {}) {
  const out = {};
  for (const key of PRODUCT_FILTER_KEYS) {
    const value = Array.isArray(raw[key]) ? raw[key][0] : raw[key];
    if (value == null || value === '') continue;
    out[key] = String(value).trim();
  }
  const page = Number.parseInt(out.page, 10);
  out.page = Number.isInteger(page) && page > 0 ? page : 1;
  return out;
}
