/**
 * Páginas iguales para todos, guardadas en la CDN (next.config.mjs les pone el tiempo).
 * Cuenta, carrito, checkout y links de mails NO van acá: nunca se cachean.
 */
export const LISTING_PATHS = Object.freeze(['/', '/tienda', '/outlet']);
export const INFO_PATHS = Object.freeze(['/privacidad', '/terminos', '/envios', '/cambios-y-devoluciones']);
const PRODUCT = /^\/tienda\/[^/]+$/;

export const isCdnPath = (pathname) => LISTING_PATHS.includes(pathname) || INFO_PATHS.includes(pathname) || PRODUCT.test(pathname);
