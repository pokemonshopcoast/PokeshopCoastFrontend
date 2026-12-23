/** Vault en memoria (tests): misma forma que GET /api/v1/vault/. */
const card = (id, name, status, extra = {}) => ({ id, name, detail: '', image_url: '', price: '5000.00', status, order_code: '', ...extra });

export const MOCK_VAULT = Object.freeze({
  lots: [
    {
      id: 3, date: '2026-12-20', due_on: '2026-12-27', status: 'pending', total: '10000.00', has_receipt: false,
      cards: [card(31, 'Mew ex', 'pending', { detail: '151/165 · 151' }), card(32, 'Gengar', 'pending')],
    },
    {
      id: 2, date: '2026-12-13', due_on: '2026-12-20', status: 'overdue', total: '5000.00', has_receipt: false,
      cards: [card(21, 'Eevee', 'overdue')],
    },
    {
      id: 1, date: '2026-12-06', due_on: '2026-12-13', status: 'paid', total: '10000.00', has_receipt: true,
      cards: [
        card(11, 'Charizard ex', 'available', { detail: '199/165 · 151' }),
        card(12, 'Pikachu', 'available'),
      ],
    },
    {
      id: 5, date: '2026-11-29', due_on: '2026-12-06', status: 'paid', total: '5000.00', has_receipt: false,
      cards: [card(13, 'Lugia', 'in_order', { order_code: 'PSC-1' })],
    },
    {
      id: 4, date: '2026-11-22', due_on: '2026-11-29', status: 'paid', total: '5000.00', has_receipt: false,
      cards: [card(14, 'Umbreon', 'delivered', { order_code: 'PSC-0' })],
    },
  ],
});

export function createMockVaultRepository(vault = MOCK_VAULT) {
  const { handles = [] } = vault;
  let { lots } = vault;
  return {
    get: async () => ({ handles, lots }),
    async sendReceipt(lotIds) {
      lots = lots.map((lot) => (lotIds.includes(lot.id)
        ? { ...lot, status: 'review', has_receipt: true, cards: lot.cards.map((c) => ({ ...c, status: 'review' })) }
        : lot));
      return { handles, lots };
    },
  };
}
