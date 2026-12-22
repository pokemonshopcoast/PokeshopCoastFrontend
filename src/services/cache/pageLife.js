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

async function withBuildRetries(load) {
  const waits = process.env.NEXT_PHASE === 'phase-production-build' ? BUILD_RETRIES_MS : [];
  for (const wait of waits) {
    try {
      return await load();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  return load();
}

/**
 * Carga un dato de una página guardada. Si el backend no responde devuelve FAILED: la página
 * muestra su esqueleto (KeepLoading reintenta) y dura un minuto. No se propaga el error
 * porque una página guardada que falla es un 500 pelado, y en el build corta el deploy.
 */
export async function loadForPage(name, load) {
  try {
    return await withBuildRetries(load);
  } catch (error) {
    console.error(`[página] no se pudo cargar "${name}":`, error?.message || error);
    await shortenPageLife();
    return FAILED;
  }
}
