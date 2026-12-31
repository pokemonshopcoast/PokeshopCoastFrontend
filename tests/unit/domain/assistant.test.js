import { describe, expect, it } from 'vitest';
import {
  botMessage,
  contextOf,
  errorMessage,
  GREETING,
  loadConversation,
  loadPause,
  parseAnswer,
  pauseFrom,
  safeHref,
  saveConversation,
  savePause,
  toBotMessage,
  userMessage,
  waitText,
  withReturn,
} from '@/domain/assistant';

const fakeStorage = (initial) => {
  const data = new Map(Object.entries(initial || {}));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
};

describe('asistente: modelo de la conversación', () => {
  it('solo acepta links de la tienda o de WhatsApp', () => {
    expect(safeHref('/tienda/charizard')).toBe('/tienda/charizard');
    expect(safeHref('https://wa.me/5492257554759?text=hola')).toContain('wa.me');
    for (const bad of ['//malo.com', 'https://malo.com', 'javascript:alert(1)', '/\\malo.com', 'http://wa.me/1', null, 5]) {
      expect(safeHref(bad)).toBeNull();
    }
  });

  it('descarta productos sin nombre o con link ajeno, y corta en 4', () => {
    const ok = { name: 'Charizard', href: '/tienda/charizard', price: 1000 };
    const reply = { text: 'Resultados', products: [{ ...ok, href: 'https://malo.com' }, { ...ok, name: '' }, ok, ok, ok, ok, ok] };
    expect(toBotMessage(reply).products).toHaveLength(4);
  });

  it('una respuesta vacía o rota no rompe el chat', () => {
    for (const reply of [undefined, {}, { text: 5, products: 'x', actions: null, chips: {} }]) {
      expect(toBotMessage(reply).text).toBeTruthy();
    }
  });

  it('recorta el mensaje del cliente', () => {
    expect(userMessage(`  ${'a'.repeat(500)}`).text).toHaveLength(300);
  });

  it('guarda y recupera la conversación, sin los errores ni lo que se está escribiendo', () => {
    const storage = fakeStorage();
    saveConversation([GREETING, userMessage('charizard'), botMessage('Mirá'), errorMessage({ status: 500 }), { ...botMessage('Est'), live: true }], storage);
    expect(loadConversation(storage).map((m) => m.text)).toEqual([GREETING.text, 'charizard', 'Mirá']);
  });

  it('si se recargó antes de la respuesta, ofrece volver a preguntar', () => {
    const storage = fakeStorage();
    saveConversation([GREETING, userMessage('¿cuál me conviene?')], storage);
    expect(loadConversation(storage).at(-1)).toMatchObject({ error: true, retry: '¿cuál me conviene?' });
  });

  it('con el guardado roto o bloqueado arranca de cero', () => {
    expect(loadConversation(fakeStorage({ 'psc-assistant-v3': '{roto' }))).toEqual([GREETING]);
    expect(loadConversation({ getItem: () => { throw new Error('bloqueado'); } })).toEqual([GREETING]);
  });

  it('ingresar vuelve a la misma página; los demás links no cambian', () => {
    expect(withReturn('/cuenta/ingresar', '/tienda/mew?x=1')).toBe('/cuenta/ingresar?next=%2Ftienda%2Fmew%3Fx%3D1');
    expect(withReturn('/cuenta/ingresar', '/cuenta/ingresar?next=/x')).toBe('/cuenta/ingresar');
    expect(withReturn('/envios', '/tienda')).toBe('/envios');
  });

  it('de contexto manda lo último que se dijo y los productos en pantalla, sin precios', () => {
    const products = [{ name: 'Pikachu', href: '/tienda/pikachu-025', price: 1 }, { name: 'Otro', href: '/tienda/otro?x=1', price: 1 }];
    const messages = [GREETING, ...Array.from({ length: 15 }, (_, i) => userMessage(`m${i}`)), toBotMessage({ text: 'Mirá', products }), errorMessage('other')];
    const { history, seen } = contextOf(messages);
    expect(history).toHaveLength(12);
    expect(history.at(-1)).toEqual({ role: 'bot', text: 'Mirá' });
    expect(seen).toEqual(['pikachu-025']);
  });
});

describe('asistente: texto de la respuesta', () => {
  it('separa párrafos, listas y negritas; el resto es texto tal cual', () => {
    const blocks = parseAnswer('Mirá:\n- El **Charizard** ex\n- <b>x</b> [link](https://malo.com)\n\nListo.');
    expect(blocks.map((b) => b.type)).toEqual(['p', 'li', 'li', 'p']);
    expect(blocks[1].parts).toEqual([{ text: 'El ', bold: false }, { text: 'Charizard', bold: true }, { text: ' ex', bold: false }]);
    expect(blocks[2].parts[0].text).toBe('<b>x</b> [link](https://malo.com)');
  });
});

describe('asistente: pausa de la IA', () => {
  it('sale del cupo que informa el servidor', () => {
    expect(pauseFrom({ retry_after: 60, reason: 'visitor' }, 1000)).toEqual({ until: 61000, reason: 'visitor' });
    for (const ai of [null, { retry_after: 0 }, { retry_after: 'x' }]) expect(pauseFrom(ai)).toBeNull();
  });

  it('dice cuánto falta en palabras', () => {
    const minutes = (n) => waitText(n * 60000, 0);
    expect([minutes(0.3), minutes(12), minutes(60), minutes(61), minutes(125)]).toEqual(['un minuto', '12 minutos', '1 hora', '1 hora y 1 minuto', '2 horas y 5 minutos']);
  });

  it('sobrevive a recargar la página y se olvida al vencer', () => {
    const storage = fakeStorage();
    savePause({ until: 5000, reason: 'day' }, storage);
    expect(loadPause(storage, 1000)).toEqual({ until: 5000, reason: 'day' });
    expect(loadPause(storage, 6000)).toBeNull();
  });
});
