import { NextResponse } from 'next/server';
import { PREVIEW_COOKIE } from '@/config/previewCookie';
import { env } from '@/config/env';
import { isLegacyCandidate, resolveLegacyPath } from '@/seo/legacyRedirect';

/**
 * OJO con el consumo: Vercel cobra una invocación y CPU cada vez que esto corre,
 * también cuando la página ya está guardada en la CDN. Por eso `config.matcher` lo
 * limita a los tres casos que lo necesitan; una visita común a la tienda no pasa por acá.
 */
export async function middleware(request) {
  const { pathname } = request.nextUrl;
  // URLs de la tienda vieja (Tiendanube) → 301 a su equivalente (ver seo/legacyRedirect.js).
  if (isLegacyCandidate(pathname)) {
    const key = process.env.INTERNAL_API_KEY;
    const target = await resolveLegacyPath(pathname, { apiUrl: env.apiUrl, headers: key ? { 'X-Internal-Key': key } : {} });
    if (target) return NextResponse.redirect(new URL(target, request.url), 301);
  }
  // El layout lee la ruta de acá: las de ALWAYS_OPEN_PATHS se ven aunque la tienda esté cerrada.
  const headers = new Headers(request.headers);
  headers.set('x-pk-path', pathname);
  if (!request.cookies.has(PREVIEW_COOKIE)) return NextResponse.next({ request: { headers } });
  // Vista previa del dueño: su propia entrada en la CDN, para que nunca le toque
  // (ni guarde) la página que ve el público. El parámetro es interno: la URL no cambia.
  const url = request.nextUrl.clone();
  url.searchParams.set('_vista', 'previa');
  return NextResponse.rewrite(url, { request: { headers } });
}

// Next lee esto sin ejecutarlo: tienen que ser textos fijos. tests/unit/middleware.test.js
// controla que coincidan con SITE_SECTIONS, ALWAYS_OPEN_PATHS y PREVIEW_COOKIE.
export const config = {
  matcher: [
    // 1. Lo que no es una sección de este sitio: puede ser una URL de la tienda vieja.
    '/((?!_next/|api/|.*\\..*|(?:acceso-desarrollo|arrepentimiento|cambios-y-devoluciones|carrito|checkout|contacto|cuenta|desuscribirse|envios|outlet|privacidad|sitemaps|terminos|tienda|vista-previa)(?:/|$)).+)',
    // 2. Siempre abiertas, aunque la tienda esté en mantenimiento.
    '/desuscribirse',
    // 3. Cualquier página, solo para quien tiene la vista previa.
    { source: '/((?!_next/|api/|.*\\..*).*)', has: [{ type: 'cookie', key: 'psc_preview' }] },
  ],
};
