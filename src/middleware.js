import { NextResponse } from 'next/server';
import { env } from '@/config/env';
import { isLegacyCandidate, resolveLegacyPath } from '@/seo/legacyRedirect';

/**
 * OJO con el consumo: Vercel cobra una invocación y CPU cada vez que esto corre,
 * también cuando la página ya está guardada en la CDN. Por eso `config.matcher` lo
 * limita a los dos casos que lo necesitan; una visita común a la tienda no pasa por acá.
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
  return NextResponse.next({ request: { headers } });
}

// Next lee esto sin ejecutarlo: tienen que ser textos fijos. tests/unit/middleware.test.js
// controla que coincidan con SITE_SECTIONS y ALWAYS_OPEN_PATHS.
export const config = {
  matcher: [
    // 1. Lo que no es una sección de este sitio: puede ser una URL de la tienda vieja.
    '/((?!_next/|api/|.*\\..*|(?:acceso-desarrollo|arrepentimiento|cambios-y-devoluciones|carrito|checkout|contacto|cuenta|desuscribirse|envios|outlet|privacidad|sitemaps|terminos|tienda|vista-previa)(?:/|$)).+)',
    // 2. Siempre abiertas, aunque la tienda todavía no haya abierto.
    '/desuscribirse',
  ],
};
