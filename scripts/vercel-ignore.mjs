/**
 * ¿Hace falta publicar este cambio? Lo corre Vercel antes de cada build (vercel.json).
 * Salida 0 = no publicar; 1 = publicar. Ante cualquier duda o error, publica.
 *
 * Solo se saltea cuando TODO lo que cambió desde la última publicación que salió bien es
 * documentación o tests. Volver a publicar el mismo commit (por ejemplo, después de cambiar
 * una variable) o uno vacío siempre publica.
 */
import { execFileSync } from 'node:child_process';

const NOT_THE_SHOP = [/^tests\//, /^docs\//, /^[^/]+\.md$/, /^vitest\.config\.mjs$/];

/** @param {string[]} files archivos que cambiaron */
export const onlyDocsOrTests = (files) => files.length > 0 && files.every((file) => NOT_THE_SHOP.some((rule) => rule.test(file)));

/** Desde la última publicación y no desde el commit anterior: un push puede traer varios. */
export function changedFiles(since, git = (args) => execFileSync('git', args, { encoding: 'utf8' })) {
  if (!/^[0-9a-f]{40}$/.test(since || '')) return [];
  // Sin renombres: un archivo de la tienda movido a tests/ figura como borrado de la tienda.
  return git(['diff', '--name-only', '--no-renames', '-z', since, 'HEAD']).split('\0').filter(Boolean);
}

if (process.argv[1]?.endsWith('vercel-ignore.mjs')) {
  let skip = false;
  try {
    const files = changedFiles(process.env.VERCEL_GIT_PREVIOUS_SHA);
    skip = process.env.VERCEL_ENV === 'production' && onlyDocsOrTests(files);
    console.log(skip ? `Solo documentación o tests (${files.length} archivos): no se publica.` : 'Se publica.');
  } catch (error) {
    console.log('No se pudo comparar con la última publicación: se publica.', error?.message || '');
  }
  process.exit(skip ? 0 : 1);
}
