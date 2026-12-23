import { beforeEach, describe, expect, it } from 'vitest';
import { availableCards, countCards, dueText, shortDate, summarizeVault } from '@/domain/vault';
import { MOCK_VAULT } from '@/services/vault/vaultRepository.mock';
import { selectCount, selectSubtotal, useCartStore } from '@/store/cartStore';

describe('summarizeVault', () => {
  it('separa lo que falta pagar, lo que se puede mandar y lo que ya salió', () => {
    const summary = summarizeVault(MOCK_VAULT.lots);
    expect(summary.total).toBe(7);
    expect(summary.unpaid.map((lot) => lot.id)).toEqual([3, 2]);
    expect(summary.owed).toBe(15000);
    expect(summary.available.map((card) => card.id)).toEqual([11, 12]);
    expect(summary.sent.map((card) => card.id)).toEqual([13, 14]);
  });

  it('con el comprobante mandado no se le sigue reclamando', () => {
    const lots = MOCK_VAULT.lots.map((lot) => (lot.id === 3 ? { ...lot, status: 'review' } : lot));
    expect(summarizeVault(lots).owed).toBe(5000);
  });

  it('sin datos no rompe', () => {
    expect(summarizeVault(undefined)).toEqual({ total: 0, unpaid: [], owed: 0, available: [], sent: [] });
  });
});

describe('fechas', () => {
  const due = (iso, now) => dueText({ due_on: iso }, new Date(now));
  it('cuenta días de calendario, no horas', () => {
    expect(shortDate('2026-12-20')).toBe('20/12');
    expect(due('2026-12-27', '2026-12-23T23:59:00')).toBe('Pagalo hasta el 27/12');
    expect(due('2026-12-24', '2026-12-23T23:59:00')).toBe('Vence mañana');
    expect(due('2026-12-23', '2026-12-23T00:01:00')).toBe('Vence hoy');
    expect(due('2026-12-22', '2026-12-23T00:01:00')).toBe('Venció el 22/12');
    expect(due('2027-01-01', '2026-12-31T20:00:00')).toBe('Vence mañana');
  });
  it('singular y plural', () => expect([countCards(1), countCards(2)]).toEqual(['1 carta', '2 cartas']));
});

describe('cartas del vault en el carrito', () => {
  const [charizard, pikachu] = availableCards(MOCK_VAULT.lots);
  const store = () => useCartStore.getState();
  beforeEach(() => store().clear());

  it('se eligen y se sacan con el mismo toque; cuentan pero no suman plata', () => {
    store().toggleVault(charizard);
    store().toggleVault(pikachu);
    expect([selectCount(store()), selectSubtotal(store())]).toEqual([2, 0]);
    store().toggleVault(charizard);
    expect(store().vault.map((card) => card.id)).toEqual([12]);
  });

  it('keepVault saca las que ya no están y no toca nada si están todas', () => {
    store().setVault([charizard, pikachu]);
    const before = store().vault;
    store().keepVault([11, 12, 99]);
    expect(store().vault).toBe(before);
    store().keepVault([12]);
    expect(store().vault.map((card) => card.id)).toEqual([12]);
  });

  it('quedan guardadas, y vaciar el carrito también las saca', () => {
    store().setVault([charizard]);
    expect(JSON.parse(localStorage.getItem('pokeshop-coast-cart')).state.vault).toEqual([
      { id: 11, name: 'Charizard ex', detail: '199/165 · 151', image_url: '' },
    ]);
    store().clear();
    expect(store().vault).toEqual([]);
  });

  it('un carrito guardado antes de que existiera el vault se sigue leyendo', async () => {
    localStorage.setItem('pokeshop-coast-cart', JSON.stringify({ state: { items: [{ id: 1, quantity: 2, final_price: 10 }] }, version: 2 }));
    await useCartStore.persist.rehydrate();
    expect(store().items).toHaveLength(1);
    expect(selectCount(store())).toBe(2);
  });
});
