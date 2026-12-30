import { unstable_cache } from 'next/cache';

const DEGRADED_SECONDS = 60;
const oneMinute = unstable_cache(async () => true, ['pagina-incompleta'], { revalidate: DEGRADED_SECONDS });

/**
 * La página que se está armando salió incompleta (el backend no respondió): que dure un
 * minuto y no un mes. Una página dura lo que su dato más corto, y este dura 60 s.
 */
export async function shortenPageLife() {
  try {
    await oneMinute();
  } catch {
    // Fuera de Next (tests) no hay cache: nada que acortar.
  }
}

/** Marca de "no cargó" (distinta de "cargó vacío"). */
export const FAILED = Symbol('failed');

/** En el build no espera nadie y el backend recibe miles de pedidos: un 5xx pasajero se vuelve a pedir. */
const BUILD_RETRIES_MS = [2000, 5000, 10000];
// Los del layout se piden antes que el producto: con menos espera, las dos juntas no se
// acercan a los 60 s que Next le da a cada página del build.
const SHARED_RETRIES_MS = [2000, 5000];

/**
 * Datos `shared` (los mismos en todas las páginas) que ya agotaron los reintentos en este
 * proceso: las páginas siguientes prueban una sola vez hasta que uno responda. Con el backend
 * caído, esperar en cada una de las 5.000 no dejaría terminar el build.
 */
const exhausted = new Set();

async function withBuildRetries(name, load, shared) {
  const building = process.env.NEXT_PHASE === 'phase-production-build';
  const waits = building && !exhausted.has(name) ? (shared ? SHARED_RETRIES_MS : BUILD_RETRIES_MS) : [];
  for (const wait of waits) {
    try {
      return await load();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  try {
    const data = await load();
    exhausted.delete(name);
    return data;
  } catch (error) {
    if (building && shared) exhausted.add(name);
    throw error;
  }
}

/**
 * Carga un dato de una página guardada. Si el backend no responde devuelve FAILED: la página
 * muestra su esqueleto (KeepLoading reintenta) y dura un minuto. No se propaga el error
 * porque una página guardada que falla es un 500 pelado, y en el build corta el deploy.
 */
export async function loadForPage(name, load, { shared = false } = {}) {
  try {
    return await withBuildRetries(name, load, shared);
  } catch (error) {
    console.error(`[página] no se pudo cargar "${name}", la página queda guardada 1 minuto:`, error?.message || error);
    await shortenPageLife();
    return FAILED;
  }
}
