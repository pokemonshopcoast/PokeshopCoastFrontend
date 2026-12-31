/** Contrato del vault: ver, mandar comprobante, cotizar y comprar con cartas. */
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, setupMswServer } from '../msw/server';
import { API, received } from '../msw/handlers';
import { createHttpClient } from '@/services/http/httpClient';
import { createHttpVaultRepository } from '@/services/vault/vaultRepository.http';
import { createHttpShippingRepository } from '@/services/shipping/shippingRepository.http';
import { createHttpOrderRepository } from '@/services/orders/orderRepository.http';
import { createOrderService, EMPTY_CHECKOUT_FORM } from '@/services/orders/orderService';
import { quoteKey } from '@/services/shipping/shippingMethods';

setupMswServer();
const client = () => createHttpClient({ baseUrl: API });
const withToken = { getCustomerToken: async () => 'tok' };
const destination = { zip: '7600', province: 'Buenos Aires', city: 'Mar del Plata' };
const form = { ...EMPTY_CHECKOUT_FORM, customer_name: 'Ash', customer_email: 'ash@coast.com', customer_phone: '2235555555', shipping_method: 'pickup_store' };

describe('/vault/', () => {
  it('trae los lotes con la sesión del comprador', async () => {
    const { lots } = await createHttpVaultRepository(client(), withToken).get();
    expect(lots[0]).toMatchObject({ id: 3, status: 'pending', cards: [{ id: 31 }, { id: 32 }] });
  });

  it('sin sesión: 401', async () => {
    await expect(createHttpVaultRepository(client()).get()).rejects.toMatchObject({ status: 401 });
  });

  it('un comprobante para varios lotes devuelve el vault actualizado', async () => {
    const { lots } = await createHttpVaultRepository(client(), withToken).sendReceipt([3, 2], 'rcpt-1', 'COAST.CLAIMS|', '15000.00');
    expect(received.vaultReceipts).toEqual([{ lot_ids: [3, 2], receipt_token: 'rcpt-1', pay_to: 'COAST.CLAIMS|', amount: '15000.00' }]);
    expect(lots.filter((lot) => lot.status === 'review').map((lot) => lot.id)).toEqual([3, 2]);
  });

  it('el archivo de un comprobante se baja con la sesión', async () => {
    const file = await createHttpVaultRepository(client(), withToken).getReceipt(7);
    expect(file.type).toBe('application/pdf');
    await expect(createHttpVaultRepository(client()).getReceipt(7)).rejects.toMatchObject({ status: 401 });
  });
});

describe('cartas en el envío', () => {
  it('la cotización lleva las cartas y la sesión; sin cartas viaja igual que siempre', async () => {
    let header;
    server.events.on('request:start', ({ request }) => { header = request.headers.get('X-Customer-Token'); });
    const shipping = createHttpShippingRepository(client(), withToken);
    await shipping.quote({ items: [], vault: [{ id: 11 }], ...destination });
    expect(received.quotes.at(-1)).toMatchObject({ items: [], vault_cards: [11] });
    expect(header).toBe('tok');
    await shipping.quote({ items: [{ id: 1, quantity: 1 }], ...destination });
    expect(received.quotes.at(-1)).not.toHaveProperty('vault_cards');
    expect(header).toBeNull();
    server.events.removeAllListeners();
  });

  it('cambiar las cartas vuelve a cotizar', () => {
    const f = { shipping_zip: '7600', shipping_province: 'Buenos Aires', shipping_city: 'MDP' };
    expect(quoteKey(f, [], [{ id: 1 }])).not.toBe(quoteKey(f, [], [{ id: 1 }, { id: 2 }]));
    expect(quoteKey(f, [], [{ id: 2 }, { id: 1 }])).toBe(quoteKey(f, [], [{ id: 1 }, { id: 2 }]));
  });
});

describe('POST /orders/ con cartas', () => {
  const orders = () => createOrderService(createHttpOrderRepository(client(), withToken));

  it('manda productos y cartas en la misma orden', async () => {
    await orders().placeOrder({ form, items: [{ id: 1, quantity: 1 }], vault: [{ id: 11 }, { id: 12 }] });
    expect(received.orders[0].body).toMatchObject({ items: [{ product_id: 1, quantity: 1 }], vault_cards: [11, 12] });
    expect(received.orders[0].customerToken).toBe('tok');
  });

  it('sin cartas el pedido viaja igual que siempre', async () => {
    await orders().placeOrder({ form, items: [{ id: 1, quantity: 1 }] });
    expect(received.orders[0].body).not.toHaveProperty('vault_cards');
  });

  it('si no hay nada que cobrar va directo a la confirmación, aunque haya elegido Mercado Pago', async () => {
    server.use(http.post(`${API}/orders/`, () => HttpResponse.json({ order: { id: 9, order_code: 'PSC-9', payment_method: 'none' } }, { status: 201 })));
    const { next } = await orders().placeOrder({ form, items: [], vault: [{ id: 11 }] });
    expect(next).toEqual({ type: 'route', href: '/checkout/confirmacion?code=PSC-9&sincargo=1' });
  });

  it('sin productos ni cartas no se manda nada', async () => {
    await expect(orders().placeOrder({ form, items: [] })).rejects.toThrow('Tu carrito está vacío.');
    expect(received.orders).toHaveLength(0);
  });
});
