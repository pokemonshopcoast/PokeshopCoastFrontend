/**
 * Vault: las cartas claimeadas por WhatsApp de un comprador (GET /vault/).
 *
 * Un lote = lo que claimeó un día. Se paga entero; pago, sus cartas quedan
 * disponibles para mandarlas cuando quiera, solas o con productos de la tienda.
 */
import { toNumber } from './money';

export const LOT_STATUS = Object.freeze({
  pending: { label: 'Falta pagar', tone: 'muted' },
  due_soon: { label: 'Por vencer', tone: 'amber' },
  overdue: { label: 'Vencido', tone: 'red' },
  review: { label: 'En revisión', tone: 'blue' },
  paid: { label: 'Pago', tone: 'green' },
});

export const CARD_STATUS = Object.freeze({
  in_order: 'En tu pedido',
  shipped: 'En camino',
  delivered: 'Entregada',
});

/** Lo que se guarda en el carrito de una carta elegida para mandar. */
export const toVaultLine = ({ id, name, detail = '', image_url = '' }) => ({ id, name, detail, image_url });

export const availableCards = (lots) => lots.flatMap((lot) => lot.cards).filter((card) => card.status === 'available');

/** Lo disponible, claim por claim (el más nuevo primero): participa en varias subastas por semana. */
export function claimsToShip(lots = []) {
  const byDate = new Map();
  lots.forEach((lot) => {
    const cards = availableCards([lot]);
    if (cards.length) byDate.set(lot.date, [...(byDate.get(lot.date) || []), ...cards]);
  });
  return [...byDate].map(([date, cards]) => ({ date, cards })).sort((a, b) => b.date.localeCompare(a.date));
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

/** '2026-12-20' → '20/12', sin pasar por la zona horaria. */
export const shortDate = (iso) => iso.split('-').slice(1).reverse().join('/');

/** "Pagalo hasta el 27/12" · "Vence mañana" · "Venció el 20/12". */
export function dueText(lot, now = new Date()) {
  const [year, month, day] = lot.due_on.split('-').map(Number);
  const days = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  if (days < 0) return `Venció el ${shortDate(lot.due_on)}`;
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return `Pagalo hasta el ${shortDate(lot.due_on)}`;
}

export const countCards = (n) => `${n} ${n === 1 ? 'carta' : 'cartas'}`;
