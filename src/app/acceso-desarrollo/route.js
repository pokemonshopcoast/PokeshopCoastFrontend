import { NextResponse } from 'next/server';
import { draftMode } from 'next/headers';
import { checkDevCredentials } from '@/services/site/siteStatus';

/**
 * POST /acceso-desarrollo  { username, password }
 * Login de desarrollo de la página de mantenimiento: si es el usuario de
 * desarrollo, este navegador ve la tienda aunque esté en mantenimiento (hasta cerrarlo).
 */
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  if (!(await checkDevCredentials(body.username, body.password))) {
    return NextResponse.json({ ok: false }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  (await draftMode()).enable();
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
