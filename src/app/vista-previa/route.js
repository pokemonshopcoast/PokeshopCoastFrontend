import { NextResponse } from 'next/server';
import { draftMode } from 'next/headers';

/**
 * Vista previa con el sitio en mantenimiento
 * ==========================================
 *   /vista-previa?token=<MAINTENANCE_PREVIEW_TOKEN>  → este navegador ve la tienda (hasta cerrarlo)
 *   /vista-previa?salir=1                            → vuelve a ver el mantenimiento
 *
 * MAINTENANCE_PREVIEW_TOKEN es una variable del servidor (sin NEXT_PUBLIC_):
 * nunca llega al navegador. La cookie es la del modo borrador de Next (siteStatus.js).
 */
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const url = new URL(request.url);
  const home = NextResponse.redirect(new URL('/', url));
  home.headers.set('Cache-Control', 'no-store');
  home.headers.set('X-Robots-Tag', 'noindex');

  if (url.searchParams.has('salir')) {
    (await draftMode()).disable();
    return home;
  }

  const expected = process.env.MAINTENANCE_PREVIEW_TOKEN;
  const token = url.searchParams.get('token') || '';
  // Sin token configurado o con uno incorrecto: a la home, sin pistas.
  if (!expected || token !== expected) return home;

  (await draftMode()).enable();
  return home;
}
