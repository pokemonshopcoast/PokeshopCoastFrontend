/**
 * Vault: las cartas claimeadas por WhatsApp de un comprador (GET /vault/).
 *
 * Una claim = lo que se llevó un día. Se abona entera y se envía entera (nunca una
 * carta suelta), sola o con productos de la tienda. El backend valida lo mismo.
 */
import { itemCount } from './cart';
import { toNumber } from './money';

export const LOT_STATUS = Object.freeze({
  pending: { label: 'Pendiente', tone: 'muted' },
  due_soon: { label: 'Por vencer', tone: 'amber' },
  overdue: { label: 'Vencida', tone: 'red' },
  review: { label: 'En revisión', tone: 'blue' },
  paid: { label: 'Abonada', tone: 'green' },
});

/** Cada comprobante que mandó: uno por transferencia. */
export const PAYMENT_STATUS = Object.freeze({
  sent: { label: 'En revisión', tone: 'blue' },
  approved: { label: 'Aprobado', tone: 'green' },
  rejected: { label: 'Rechazado', tone: 'red' },
});

export const CARD_STATUS = Object.freeze({
  in_order: 'En preparación',
  shipped: 'Enviada',
  delivered: 'Entregada',
});

/** Lo que se guarda en el carrito de una carta elegida para mandar. */
export const toVaultLine = ({ id, name, detail = '', image_url = '' }, date) => ({ id, name, detail, image_url, date });

export const availableCards = (lots) => lots.flatMap((lot) => lot.cards).filter((card) => card.status === 'available');

/** Cartas sueltas → [{ date, cards }], la claim más nueva primero. `dateOf`: de qué día es cada una. */
export function groupByClaim(cards, dateOf = (card) => card.date) {
  const byDate = new Map();
  cards.forEach((card) => byDate.set(dateOf(card), [...(byDate.get(dateOf(card)) || []), card]));
  return [...byDate].map(([date, list]) => ({ date, cards: list })).sort((a, b) => b.date.localeCompare(a.date));
}

/** Las claims abonadas que todavía no se enviaron, con sus cartas listas para el carrito. */
export const claimsToShip = (lots = []) => groupByClaim(lots.flatMap((lot) => availableCards([lot]).map((card) => toVaultLine(card, lot.date))));

/** Las que ya van en un pedido, claim por claim y pedido por pedido. */
export function claimsSent(lots = []) {
  const byOrder = new Map();
  lots.forEach((lot) => lot.cards.filter((card) => card.status in CARD_STATUS).forEach((card) => {
    const key = `${lot.date}|${card.order_code}|${card.status}`;
    if (!byOrder.has(key)) byOrder.set(key, { key, date: lot.date, order_code: card.order_code, status: card.status, cards: [] });
    byOrder.get(key).cards.push(card);
  }));
  return [...byOrder.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** Lo elegido, puesto al día: afuera lo que ya no está, y cada claim elegida queda completa. */
export function syncSelection(selection, lots) {
  const chosen = new Set(selection.map((card) => card.id));
  return claimsToShip(lots).filter((claim) => claim.cards.some((card) => chosen.has(card.id))).flatMap((claim) => claim.cards);
}

/** Todo lo que muestra el vault, separado por lo que se puede hacer con cada cosa. */
export function summarizeVault(lots = []) {
  const cards = lots.flatMap((lot) => lot.cards);
  const unpaid = lots.filter((lot) => lot.status !== 'paid');
  return {
    total: cards.length,
    unpaid,
    // Con el comprobante mandado ya no se le reclama: lo tiene que mirar la tienda.
    owed: unpaid.filter((lot) => lot.status !== 'review').reduce((sum, lot) => sum + toNumber(lot.total), 0),
    available: availableCards(lots),
    sent: cards.filter((card) => card.status in CARD_STATUS),
  };
}

/**
 * Lo que falta pagar → una transferencia por cuenta: [{ key, account, lots }]. Las de la misma
 * cuenta se suman en una. `account` null: la tienda todavía no cargó datos y se piden por WhatsApp.
 */
export function groupByAccount(lots) {
  const byKey = new Map();
  lots.forEach((lot) => {
    const key = lot.pay_to?.key ?? '';
    if (!byKey.has(key)) byKey.set(key, { key, account: lot.pay_to || null, lots: [] });
    byKey.get(key).lots.push(lot);
  });
  return [...byKey.values()];
}

/** Las claims que está pagando, como están ahora: salen las que ya no se deben, salvo las que mandó recién. */
export function withFreshLots(lots, fresh, sentIds) {
  const now = new Map(fresh.map((lot) => [lot.id, lot]));
  return lots.flatMap((lot) => {
    if (sentIds.includes(lot.id)) return [lot];
    const current = now.get(lot.id);
    return current && !['paid', 'review'].includes(current.status) ? [current] : [];
  });
}

/** '2026-12-20' → '20/12', sin pasar por la zona horaria. */
export const shortDate = (iso) => iso.split('-').slice(1).reverse().join('/');

/** "Vence el 27/12" · "Vence mañana" · "Venció el 20/12". */
export function dueText(lot, now = new Date()) {
  const [year, month, day] = lot.due_on.split('-').map(Number);
  const days = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  if (days < 0) return `Venció el ${shortDate(lot.due_on)}`;
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return `Vence el ${shortDate(lot.due_on)}`;
}

export const countCards = (n) => `${n} ${n === 1 ? 'carta' : 'cartas'}`;
export const countClaims = (n) => `${n} ${n === 1 ? 'claim' : 'claims'}`;

/** Lo que lleva el envío: "1 claim · 4 cartas · 2 productos". */
export function shipmentText(vault, items) {
  const products = itemCount(items);
  return [countClaims(groupByClaim(vault).length), countCards(vault.length), products > 0 && `${products} ${products === 1 ? 'producto' : 'productos'}`].filter(Boolean).join(' · ');
}
