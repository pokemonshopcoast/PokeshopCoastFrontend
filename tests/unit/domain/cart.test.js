import { describe, expect, it } from 'vitest';
import { addLine, computeTotals, itemCount, setLineQuantity, subtotalOf, syncLines } from '@/domain/cart';

const product = (over = {}) => ({ id: 1, slug: 'p', name: 'P', price_ars: '1000', final_price: '1000', in_stock: true, stock_quantity: 3, ...over });

describe('addLine', () => {
  it('agrega una línea nueva', () => {
    const { items, added } = addLine([], product());
    expect(added).toBe(true);
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(1);
  });

  it('no supera el stock', () => {
    let state = addLine([], product(), 2).items;
    const result = addLine(state, product(), 5);
    expect(result.items[0].quantity).toBe(3);
    state = result.items;
    expect(addLine(state, product()).added).toBe(false);
  });

  it('rechaza productos sin stock', () => {
    expect(addLine([], product({ in_stock: false })).added).toBe(false);
  });

  it('no muta el array original', () => {
    const original = [];
    addLine(original, product());
    expect(original).toEqual([]);
  });
});

describe('setLineQuantity / syncLines', () => {
  it('cantidad 0 quita la línea', () => {
    const items = addLine([], product()).items;
    expect(setLineQuantity(items, 1, 0)).toEqual([]);
  });

  it('sync marca sin stock lo que el backend ya no devuelve y actualiza precios', () => {
    const items = [...addLine([], product()).items, ...addLine([], product({ id: 2 })).items];
    const synced = syncLines(items, [product({ final_price: '800' })]);
    expect(synced[0].final_price).toBe('800');
    expect(synced[1]).toMatchObject({ in_stock: false, stock_quantity: 0 });
  });
});

describe('totales', () => {
  it('suma subtotal y unidades', () => {
    const items = addLine([], product(), 2).items;
    expect(subtotalOf(items)).toBe(2000);
    expect(itemCount(items)).toBe(2);
  });

  it('el recargo de tarjeta va solo sobre los productos con el cupón, nunca sobre el envío (como Crack)', () => {
    const t = computeTotals({ subtotal: 10000, discountPercent: 10, shipping: 1000, surchargePercent: 10 });
    expect(t.discount).toBe(1000);
    expect(t.surcharge).toBe(900); // 10% de 9000; el envío no suma recargo
    expect(t.total).toBe(10900); // 9000 + 900 + 1000
  });

  it('con transferencia no hay recargo pero se calcula cuánto te ahorrás y el total con MP', () => {
    const t = computeTotals({ subtotal: 10000, shipping: 1000, surchargePercent: 0, cardSurchargePercent: 10 });
    expect(t.surcharge).toBe(0);
    expect(t.total).toBe(11000);
    expect(t.cardSurcharge).toBe(1000);
    expect(t.transferTotal).toBe(11000);
    expect(t.cardTotal).toBe(12000);
  });

  it('con MP el total del otro medio es el de transferencia', () => {
    const t = computeTotals({ subtotal: 20000, shipping: 0, surchargePercent: 15 });
    expect(t.total).toBe(23000);
    expect(t.transferTotal).toBe(20000);
    expect(t.cardTotal).toBe(23000);
  });

  it('redondea el recargo a pesos enteros, igual que el backend', () => {
    expect(computeTotals({ subtotal: 999, surchargePercent: 12.5 }).surcharge).toBe(125);
  });

  it('envío "a calcular" (null) no suma', () => {
    expect(computeTotals({ subtotal: 5000, shipping: null }).total).toBe(5000);
  });

  it('el descuento nunca deja el total negativo', () => {
    expect(computeTotals({ subtotal: 500, discountFixed: 9999 }).total).toBe(0);
  });
});

describe('freeShippingStatus (envío gratis)', () => {
  const config = { free_shipping: { enabled: true, min_total: 100000 } };

  it('apagado o sin monto: nunca aplica', async () => {
    const { freeShippingStatus } = await import('@/domain/cart');
    expect(freeShippingStatus({ free_shipping: { enabled: false, min_total: 100000 } }, 500000).applies).toBe(false);
    expect(freeShippingStatus({ free_shipping: { enabled: true, min_total: 0 } }, 500000).enabled).toBe(false);
    expect(freeShippingStatus(null, 500000).enabled).toBe(false);
  });

  it('desde el monto mínimo aplica; antes dice cuánto falta', async () => {
    const { freeShippingStatus } = await import('@/domain/cart');
    expect(freeShippingStatus(config, 100000)).toMatchObject({ applies: true, missing: 0 });
    expect(freeShippingStatus(config, 75000)).toMatchObject({ applies: false, missing: 25000 });
  });

  it('sale gratis solo la opción más barata a sucursal', async () => {
    const { shipsFree } = await import('@/services/shipping/shippingMethods');
    const { MOCK_SHIPPING_OPTIONS } = await import('@/services/shipping/shippingRepository.mock');
    const free = (applies) => MOCK_SHIPPING_OPTIONS.filter((option) => shipsFree({ applies }, option)).map((option) => option.token);
    expect(free(true)).toEqual(['q-ca-suc']);
    expect(free(false)).toEqual([]);
    expect(shipsFree({ applies: true }, null)).toBe(false);
  });
});

describe('cupón que excluye sellados', () => {
  it('descuenta solo sobre lo que no es sellado', async () => {
    const { discountableSubtotal } = await import('@/domain/cart');
    const items = [
      { id: 1, category: 'Singles', final_price: '100000', quantity: 1 },
      { id: 2, category: 'Sellados', final_price: '50000', quantity: 1 },
    ];
    const base = discountableSubtotal(items, true);
    expect(base).toBe(100000);
    const totals = computeTotals({ subtotal: subtotalOf(items), discountBase: base, discountPercent: 10 });
    expect(totals.discount).toBe(10000);
    expect(computeTotals({ subtotal: 150000, discountPercent: 10 }).discount).toBe(15000);
  });

  it('con solo sellados no descuenta nada', async () => {
    const { discountableSubtotal } = await import('@/domain/cart');
    const items = [{ id: 2, category: 'Sellados', final_price: '50000', quantity: 2 }];
    expect(computeTotals({ subtotal: 100000, discountBase: discountableSubtotal(items, true), discountFixed: 5000 }).discount).toBe(0);
  });
});
