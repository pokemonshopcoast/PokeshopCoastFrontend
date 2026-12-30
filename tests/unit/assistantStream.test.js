import { describe, expect, it, vi } from 'vitest';
import { createHttpAssistantRepository } from '@/services/assistant/assistantRepository.http';
import { createHttpClient } from '@/services/http/httpClient';

const encoder = new TextEncoder();
let token = null;
function respond(chunks, init = {}) {
  const body = new ReadableStream({
    start(controller) {
      chunks.forEach((c) => controller.enqueue(typeof c === 'string' ? encoder.encode(c) : c));
      controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' }, ...init });
}
const event = (data) => `data: ${JSON.stringify(data)}\n\n`;
const repository = (...responses) => {
  const fetch = vi.fn();
  responses.forEach((r) => fetch.mockImplementationOnce(async () => r));
  vi.stubGlobal('fetch', fetch);
  return { fetch, repo: createHttpAssistantRepository(createHttpClient({ baseUrl: 'http://api' }), { getCustomerToken: async () => token }) };
};
const done = event({ type: 'done', reply: { text: 'Envíos sí' }, ai: null });

describe('asistente: respuesta de a poco', () => {
  it('arma los eventos aunque lleguen cortados en cualquier lado, incluso a mitad de una letra', async () => {
    const bytes = encoder.encode(event({ type: 'status', state: 'thinking' }) + event({ type: 'delta', text: 'Envíos ' }) + done);
    const { repo, fetch } = repository(respond([...bytes].map((byte) => new Uint8Array([byte]))));
    const seen = [];
    const result = await repo.chat({ message: 'hola', history: [], seen: [] }, { onStatus: (s) => seen.push(s), onText: (t) => seen.push(t) });
    expect(seen).toEqual(['thinking', 'Envíos ']);
    expect(result).toEqual({ reply: { text: 'Envíos sí' }, ai: null, private: false, step: null });
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty('X-Customer-Token');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).not.toHaveProperty('claims');
  });

  it('con sesión manda el token, y el paso de los claims va y vuelve', async () => {
    token = 'mi-sesion';
    const { repo, fetch } = repository(respond([event({ type: 'done', reply: { text: 'ok' }, ai: null, private: true, step: { name: '', number: '3778' } })]));
    const result = await repo.chat({ message: '3778', history: [], seen: [], claims: { name: '', number: '' } });
    token = null;
    expect(fetch.mock.calls[0][1].headers['X-Customer-Token']).toBe('mi-sesion');
    expect(JSON.parse(fetch.mock.calls[0][1].body).claims).toEqual({ name: '', number: '' });
    expect(result).toMatchObject({ private: true, step: { name: '', number: '3778' } });
  });

  it('una respuesta que se corta sin terminar es un error, no una respuesta vacía', async () => {
    const { repo } = repository(respond([event({ type: 'delta', text: 'Hol' })]));
    await expect(repo.chat({ message: 'hola' })).rejects.toMatchObject({ status: 502 });
  });

  it('con un backend sin la charla con IA usa el chat básico', async () => {
    const { repo, fetch } = repository(new Response('{}', { status: 404 }), new Response(JSON.stringify({ text: 'Básico' }), { status: 200 }));
    expect(await repo.chat({ message: 'hola' })).toEqual({ reply: { text: 'Básico' }, ai: null, private: false, step: null });
    expect(fetch.mock.calls[1][0]).toBe('http://api/assistant/ask/');
  });

  it('pasa los límites (429) como error de la API', async () => {
    const { repo } = repository(new Response('{"detail":"x"}', { status: 429 }));
    await expect(repo.chat({ message: 'hola' })).rejects.toMatchObject({ status: 429 });
  });
});
