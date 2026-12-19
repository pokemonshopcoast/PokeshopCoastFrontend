import { describe, expect, it } from 'vitest';
import { GREETING, errorMessage, loadConversation, safeHref, saveConversation, toBotMessage, userMessage } from '@/domain/assistant';

const fakeStorage = (initial) => {
  const data = new Map(Object.entries(initial || {}));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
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
    expect(userMessage(`  ${'a'.repeat(500)}`).text).toHaveLength(200);
  });

  it('guarda y recupera la conversación, sin los errores', () => {
    const storage = fakeStorage();
    saveConversation([GREETING, userMessage('charizard'), errorMessage({ status: 500 })], storage);
    expect(loadConversation(storage).map((m) => m.text)).toEqual([GREETING.text, 'charizard']);
  });

  it('con el guardado roto o bloqueado arranca de cero', () => {
    expect(loadConversation(fakeStorage({ 'psc-assistant-v2': '{roto' }))).toEqual([GREETING]);
    expect(loadConversation({ getItem: () => { throw new Error('bloqueado'); } })).toEqual([GREETING]);
  });
});
