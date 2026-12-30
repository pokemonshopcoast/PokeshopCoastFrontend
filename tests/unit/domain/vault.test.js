import { beforeEach, describe, expect, it } from 'vitest';
import { claimsSent, claimsToShip, countCards, dueText, groupByAccount, shortDate, summarizeVault, withFreshLots } from '@/domain/vault';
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

describe('una transferencia por cuenta', () => {
  const lot = (id, key, extra) => ({ id, status: 'pending', pay_to: key && { key, alias: key }, ...extra });

  it('las de la misma cuenta van juntas y las que no tienen datos, aparte', () => {
    const groups = groupByAccount([lot(1, 'A'), lot(2, 'B'), lot(3, 'A'), lot(4, null)]);
    expect(groups.map(({ key, account, lots }) => [key, account?.alias, lots.map(({ id }) => id)])).toEqual([['A', 'A', [1, 3]], ['B', 'B', [2]], ['', undefined, [4]]]);
  });

  it('al actualizar salen las que ya no se deben, cambia la cuenta y queda lo que mandó recién', () => {
    const fresh = [lot(1, null, { status: 'review' }), lot(2, 'C'), lot(3, null, { status: 'paid' })];
    expect(withFreshLots([lot(1, 'A'), lot(2, 'B'), lot(3, 'B'), lot(4, 'B')], fresh, [1]).map(({ id, pay_to: to }) => [id, to?.key])).toEqual([[1, 'A'], [2, 'C']]);
  });
});

describe('fechas', () => {
  const due = (iso, now) => dueText({ due_on: iso }, new Date(now));
  it('cuenta días de calendario, no horas', () => {
    expect(shortDate('2026-12-20')).toBe('20/12');
    expect(due('2026-12-27', '2026-12-23T23:59:00')).toBe('Vence el 27/12');
    expect(due('2026-12-24', '2026-12-23T23:59:00')).toBe('Vence mañana');
    expect(due('2026-12-23', '2026-12-23T00:01:00')).toBe('Vence hoy');
    expect(due('2026-12-22', '2026-12-23T00:01:00')).toBe('Venció el 22/12');
    expect(due('2027-01-01', '2026-12-31T20:00:00')).toBe('Vence mañana');
  });
  it('singular y plural', () => expect([countCards(1), countCards(2)]).toEqual(['1 carta', '2 cartas']));
});

describe('las claims van enteras en el carrito', () => {
  const paid = MOCK_VAULT.lots[2];
  const newer = { ...paid, id: 9, date: '2026-12-18', cards: [{ ...paid.cards[0], id: 91 }, { ...paid.cards[0], id: 92 }, { ...paid.cards[0], id: 93, status: 'in_order', order_code: 'PSC-7' }] };
  const lots = [paid, newer];
  const store = () => useCartStore.getState();
  const ids = () => store().vault.map((card) => card.id);
  beforeEach(() => store().clear());

  it('se agrupan por fecha, la más nueva primero, y las enviadas por pedido', () => {
    expect(claimsToShip(lots).map((claim) => [claim.date, claim.cards.map((card) => card.id)])).toEqual([['2026-12-18', [91, 92]], ['2026-12-06', [11, 12]]]);
    expect(claimsSent([...lots, ...MOCK_VAULT.lots]).map((claim) => [claim.date, claim.order_code, claim.cards.length]))
      .toEqual([['2026-12-18', 'PSC-7', 1], ['2026-11-29', 'PSC-1', 1], ['2026-11-22', 'PSC-0', 1]]);
  });

  it('se suman y se sacan enteras; cada claim cuenta como una y no suma plata', () => {
    const [first, second] = claimsToShip(lots);
    store().toggleClaim(first.cards);
    store().toggleClaim(second.cards);
    expect([ids(), selectCount(store()), selectSubtotal(store())]).toEqual([[91, 92, 11, 12], 2, 0]);
    store().toggleClaim(first.cards);
    expect(ids()).toEqual([11, 12]);
  });

  it('syncVault completa las que quedaron a medias, saca las que no están y no toca nada si está bien', () => {
    store().setVault([{ id: 12, name: 'Pikachu', date: '2026-12-06' }, { id: 77, name: 'Otra', date: '2026-12-01' }]);
    store().syncVault(lots);
    expect(ids()).toEqual([11, 12]);
    const before = store().vault;
    store().syncVault(lots);
    expect(store().vault).toBe(before);
    store().syncVault([]);
    expect(ids()).toEqual([]);
  });

  it('quedan guardadas, y vaciar el carrito también las saca', () => {
    store().setVault(claimsToShip([paid])[0].cards.slice(0, 1));
    expect(JSON.parse(localStorage.getItem('pokeshop-coast-cart')).state.vault).toEqual([
      { id: 11, name: 'Charizard ex', detail: '199/165 · 151', image_url: '', date: '2026-12-06' },
    ]);
    store().clear();
    expect(store().vault).toEqual([]);
  });

  it('un carrito de una versión anterior conserva los productos', async () => {
    localStorage.setItem('pokeshop-coast-cart', JSON.stringify({ state: { items: [{ id: 1, quantity: 2, final_price: 10 }], vault: [{ id: 11, name: 'Sin fecha' }] }, version: 2 }));
    await useCartStore.persist.rehydrate();
    expect(store().items).toHaveLength(1);
    expect([store().vault, selectCount(store())]).toEqual([[], 2]);
  });
});
