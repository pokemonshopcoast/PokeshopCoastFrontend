import { ApiError, NETWORK_MESSAGE } from './ApiError';
import { internalHeaders } from './internalHeaders';

const RETRY_MS = 400;

/**
 * Cliente HTTP mínimo sobre fetch. Todos los repositorios HTTP lo reciben por
 * parámetro (inyección), así en los tests se le pasa otra baseUrl o se
 * intercepta con MSW sin tocar el código de producción.
 *
 * @param {object} options
 * @param {string} options.baseUrl
 * @param {() => Promise<Record<string,string>>|Record<string,string>} [options.getHeaders] headers dinámicos (token)
 */
export function createHttpClient({ baseUrl, getHeaders = () => ({}) }) {
  async function send(path, { method = 'GET', body, headers = {}, as = 'json', ...init } = {}) {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const dynamicHeaders = (await getHeaders()) || {};

    let res;
    try {
      // globalThis.fetch se resuelve en cada llamada: MSW lo parchea en los tests.
      res = await globalThis.fetch(`${baseUrl}${path}`, {
        ...init,
        method,
        headers: {
          Accept: 'application/json',
          ...(isFormData || body == null ? {} : { 'Content-Type': 'application/json' }),
          ...internalHeaders(),
          ...dynamicHeaders,
          ...headers,
        },
        body: body == null ? undefined : isFormData ? body : JSON.stringify(body),
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      throw new ApiError(NETWORK_MESSAGE, { status: 0 });
    }

    if (res.status === 204) return null;
    if (as === 'blob' && res.ok) return res.blob();
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw ApiError.fromResponse(res.status, data);
    return data;
  }

  /**
   * En el servidor, un GET que falla por red o 5xx se reintenta una vez: la
   * página que se arma queda guardada en la CDN y no tiene que guardarse con
   * el error. En el navegador no (KeepLoading ya reintenta).
   */
  async function request(path, init = {}) {
    try {
      return await send(path, init);
    } catch (error) {
      const canRetry = typeof window === 'undefined' && (init.method || 'GET') === 'GET' && error instanceof ApiError && (error.status === 0 || error.status >= 500);
      if (!canRetry) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      return send(path, init);
    }
  }

  /**
   * POST que responde de a poco (text/event-stream): llama a `onEvent` con cada
   * evento apenas llega. Los headers de sesión no van solos: si hacen falta, se pasan en `headers`.
   */
  async function stream(path, body, { signal, onEvent, headers = {} }) {
    let res;
    try {
      res = await globalThis.fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { Accept: 'text/event-stream, application/json', 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
        signal,
      });
    } catch (error) {
      if (signal?.aborted) throw signal.reason ?? error;
      throw new ApiError(NETWORK_MESSAGE, { status: 0 });
    }
    if (!res.ok) throw ApiError.fromResponse(res.status, await res.json().catch(() => ({})));

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop();
        for (const chunk of chunks) if (chunk.startsWith('data: ')) onEvent(JSON.parse(chunk.slice(6)));
      }
    } catch (error) {
      if (signal?.aborted) throw signal.reason ?? error;
      throw new ApiError(NETWORK_MESSAGE, { status: 0 });
    } finally {
      reader.cancel().catch(() => {});
    }
  }

  return {
    request,
    stream,
    get: (path, init) => request(path, { ...init, method: 'GET' }),
    post: (path, body, init) => request(path, { ...init, method: 'POST', body }),
    patch: (path, body, init) => request(path, { ...init, method: 'PATCH', body }),
    delete: (path, init) => request(path, { ...init, method: 'DELETE' }),
  };
}

/** DRF paginado ({ results }) o lista pelada → lista. */
export function unwrapList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

/** Objeto → "?a=1&b=2", sin vacíos. "" si no queda nada. */
export function toQuery(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null || value === '') continue;
    qs.set(key, String(value));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}
