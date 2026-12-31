/**
 * Datos de las fichas entre publicaciones (APAGADO salvo que exista KEEP_PRODUCT_DATA)
 * ====================================================================================
 * Hoy cada publicación vuelve a pedir y a guardar los datos de las ~5.000 fichas, aunque no
 * haya cambiado ninguno (X-Data-Version, services/http/pageData.js). Prendido, el build reusa los
 * guardados, pero solo si el backend confirma en ese momento que el producto sigue igual:
 *
 *   1. El build ya baja la lista de productos. Cada fila trae cuándo cambió y sus precios de hoy
 *      (backend: apps/seo/services.py). Eso forma la clave de lo guardado: si algo es distinto, la
 *      clave es otra y se pide de nuevo. No depende de que haya llegado el aviso del backend.
 *   2. Además, el producto leído se compara con la lista: si el precio no es el mismo, se descarta.
 *   3. Sin lista, sin precio en la lista o ante cualquier error: como siempre, dato nuevo.
 *
 * Fuera del build no cambia nada: una ficha que se rearma por un aviso pide el dato de nuevo.
 *
 * KEEP_PRODUCT_DATA=1 lo prende; otro valor (2, 3…) descarta todo lo guardado; sin la variable, apagado.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const generation = () => process.env.KEEP_PRODUCT_DATA || '';
const building = () => process.env.NEXT_PHASE === 'phase-production-build';
// Con la versión del build en el nombre: nunca se lee la lista de otra publicación.
const file = () => join(tmpdir(), `fichas-${process.env.DATA_VERSION}.json`);

const slugOf = (row) => decodeURIComponent(/^\/tienda\/([^/?#]+)$/.exec(row.path || '')?.[1] || '');
const usable = (row) => Boolean(slugOf(row) && row.lastmod && row.price != null && row.list_price != null);

/** generateStaticParams, una vez por build: deja la lista a mano para los procesos que arman las fichas. */
export async function saveProductList(rows) {
  if (!generation() || !building()) return;
  const list = Object.fromEntries(rows.filter(usable).map((row) => [slugOf(row), [row.lastmod, String(row.price), String(row.list_price)]]));
  await writeFile(file(), JSON.stringify(list)).catch((error) => console.error('[fichas] no se pudo guardar la lista:', error?.message));
}

let loading = null;
const productList = () => (loading ??= readFile(file(), 'utf8').then(JSON.parse).catch(() => ({})));

/**
 * @param {string} slug
 * @param {(version?: string) => Promise<object|null>} load pide el producto; con `version`, con esa clave
 */
export async function loadKeptProduct(slug, load) {
  if (!generation() || !building()) return load();
  const list = await productList();
  const row = Object.hasOwn(list, slug) ? list[slug] : null;
  if (!row) return load();
  const [, price, listPrice] = row;
  const product = await load(['fijo', generation(), ...row].join('|'));
  const same = product && Number(product.final_price) === Number(price) && Number(product.price_ars) === Number(listPrice);
  return same ? product : load();
}

/** Solo tests. */
export const forgetProductList = () => { loading = null; };
