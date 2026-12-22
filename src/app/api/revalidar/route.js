import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { tagsFor } from '@/config/cacheTags';

/**
 * POST /api/revalidar — el backend avisa que algo cambió en el admin.
 * ===================================================================
 * Header: X-Internal-Key (la misma INTERNAL_API_KEY que ya comparten).
 * Body:   { "products": ["slug", …], "catalog": true, "all": true }
 *   products → las fichas de esos productos
 *   catalog  → home, catálogo y outlet
 *   all      → todas las páginas públicas (banners, mantenimiento, cargas masivas)
 *
 * Solo se borran las páginas que usan esos datos (y los datos guardados): la próxima
 * visita ya ve lo nuevo. Si este aviso falla, precio y stock igual se corrigen en vivo y
 * la copia vence sola (LIFE en config/cacheTags.js).
 */
export const dynamic = 'force-dynamic';

function authorized(request) {
  const expected = process.env.INTERNAL_API_KEY;
  const given = request.headers.get('x-internal-key');
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const reply = (body, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  if (!authorized(request)) return reply({ ok: false }, 401);
  const tags = tagsFor((await request.json().catch(() => null)) || {});
  if (!tags.length) return reply({ ok: false, error: 'Nada para actualizar.' }, 400);
  try {
    tags.forEach((tag) => revalidateTag(tag));
    return reply({ ok: true, tags: tags.length });
  } catch (error) {
    console.error('[revalidar]', error?.message || error);
    return reply({ ok: false }, 502);
  }
}
