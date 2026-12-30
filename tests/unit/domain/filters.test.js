import { describe, expect, it } from 'vitest';
import { categoryChangeParams, normalizeFilters, splitValues, toggleValue } from '@/domain/catalog';

describe('filtros de selección múltiple', () => {
  it('agrega y saca valores sin repetir', () => {
    expect(toggleValue('', 'NM')).toBe('NM');
    expect(toggleValue('NM', 'LP')).toBe('NM,LP');
    expect(toggleValue('NM,LP', 'NM')).toBe('LP');
    expect(toggleValue('LP', 'LP')).toBe('');
  });

  it('separa por coma ignorando vacíos', () => {
    expect(splitValues(' base-set, ,151 ')).toEqual(['base-set', '151']);
    expect(splitValues(undefined)).toEqual([]);
  });

  it('la expansión y la rareza viajan a la API', () => {
    expect(normalizeFilters({ set: 'base-set', rarity: 'Holo Rare', page: '2' })).toEqual({ set: 'base-set', rarity: 'Holo Rare', page: 2 });
  });

  it('el artista viaja a la API, admite varios y se limpia al cambiar de categoría', () => {
    expect(normalizeFilters({ artist: 'ken-sugimori,mitsuhiro-arita' })).toEqual({ artist: 'ken-sugimori,mitsuhiro-arita', page: 1 });
    expect(categoryChangeParams(new URLSearchParams('category=singles&artist=ken-sugimori'), 'sellados').toString()).toBe('category=sellados');
  });
});
