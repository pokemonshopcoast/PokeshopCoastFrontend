import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { changedFiles, onlyDocsOrTests } from '../../scripts/vercel-ignore.mjs';

const SHA = 'a'.repeat(40);

describe('qué cambios no publican la tienda', () => {
  it.each([
    [['README.md'], true],
    [['tests/unit/a.test.js', 'docs/notas.md', 'vitest.config.mjs'], true],
    [['README.md', 'src/app/page.js'], false],
    [['package-lock.json'], false],
    [['vercel.json'], false],
    [['next.config.mjs'], false],
    [['public/llms.md'], false],
    [['src/config/textos.md'], false],
    [[], false], // el mismo commit o uno vacío: se publica
  ])('%j → saltear: %s', (files, expected) => expect(onlyDocsOrTests(files)).toBe(expected));

  it('sin la última publicación no se compara nada (y entonces publica)', () => {
    const git = vi.fn();
    for (const sha of [undefined, '', 'main; rm']) expect(changedFiles(sha, git)).toEqual([]);
    expect(git).not.toHaveBeenCalled();
  });

  it('compara con la última publicación, con los renombres como borrado y alta', () => {
    const git = vi.fn(() => 'src/a b.js\0tests/a b.js\0');
    expect(changedFiles(SHA, git)).toEqual(['src/a b.js', 'tests/a b.js']);
    expect(git).toHaveBeenCalledWith(['diff', '--name-only', '--no-renames', '-z', SHA, 'HEAD']);
  });

  it('main siempre arma y las demás ramas no, salvo las prueba-*', () => {
    const { git, ignoreCommand } = JSON.parse(readFileSync('vercel.json', 'utf8'));
    expect(git.deploymentEnabled).toEqual({ '**': false, main: true, 'prueba-*': true });
    expect(ignoreCommand).toBe('node scripts/vercel-ignore.mjs');
  });
});
