import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AssistantChat from '@/components/assistant/AssistantChat';

const chat = vi.fn();
vi.mock('@/services/container', () => ({ getServices: () => ({ assistant: { chat } }) }));

const reply = {
  intent: 'product',
  text: 'Esto tenemos de “Charizard”:',
  products: [{ name: 'Charizard 004/102 — Base Set', href: '/tienda/charizard', price: 1201260, image: '', badge: 'NM', discount: 0 }],
  related: false,
  actions: [{ label: 'Ver todos', url: '/tienda?search=charizard', kind: 'link' }],
  chips: [],
};
const answer = (over = {}, ai = null) => ({ reply: { ...reply, ...over }, ai });
const field = () => screen.getByLabelText('Escribí tu consulta');
const log = () => within(screen.getByRole('log'));
const type = (text) => userEvent.type(field(), `${text}{Enter}`);
const open = (props) => render(<AssistantChat open onClose={() => {}} {...props} />);

beforeEach(() => {
  chat.mockReset();
  sessionStorage.clear();
  // Menos movimiento: el texto aparece entero, sin esperar la animación.
  window.matchMedia = vi.fn((query) => ({ matches: query.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollTo = vi.fn();
});

describe('chat del asistente', () => {
  it('muestra "Pensando" al instante, y después el producto con su precio y su link', async () => {
    chat.mockResolvedValue(answer());
    open();
    await type('charizard');
    expect(log().getByText('Pensando')).toBeInTheDocument();
    expect(field()).toHaveValue('');
    const card = await screen.findByRole('link', { name: /Charizard 004\/102.*1\.201\.260/ });
    expect(card).toHaveAttribute('href', '/tienda/charizard');
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute('href', '/tienda?search=charizard');
    expect(log().queryByText('Pensando')).toBeNull();
  });

  it('va mostrando la respuesta a medida que llega y no la duplica al terminar', async () => {
    let on;
    let finish;
    chat.mockImplementation((_, handlers) => {
      on = handlers;
      return new Promise((resolve) => { finish = resolve; });
    });
    open();
    await type('¿cuál me conviene?');
    act(() => on.onText('El Pikachu. '));
    expect(await log().findByText('Pikachu.')).toBeInTheDocument();
    act(() => on.onStatus('searching'));
    expect(await log().findByText('Buscando en la tienda')).toBeInTheDocument();
    expect(log().queryByText('Pikachu.')).toBeNull();
    act(() => on.onText('El Charmander.'));
    await act(async () => finish(answer({ text: 'El Charmander.', products: [], actions: [] })));
    await waitFor(() => expect(log().getAllByText('Charmander.')).toHaveLength(1));
  });

  it('si falla, "Probar de nuevo" no repite el mensaje de la persona', async () => {
    chat.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 })).mockResolvedValueOnce(answer());
    open();
    await type('charizard');
    await userEvent.click(await screen.findByRole('button', { name: 'Probar de nuevo' }));
    await screen.findByRole('link', { name: /Charizard/ });
    expect(screen.queryByRole('button', { name: 'Probar de nuevo' })).toBeNull();
    expect(log().getAllByText('charizard')).toHaveLength(1);
    expect(chat.mock.calls.map(([body]) => [body.message, body.history])).toEqual([['charizard', []], ['charizard', []]]);
  });

  it('avisa en la tarjeta lo que se pasa del presupuesto, y manda lo ya pedido', async () => {
    const [product] = reply.products;
    chat.mockResolvedValue(answer({ products: [{ ...product, over_budget: true }, { ...product, name: 'Otra', href: '/tienda/otra' }], chips: ['Slabs PSA hasta $30.000'] }));
    open();
    await type('PSA 8');
    await screen.findByRole('link', { name: /Otra/ });
    await type('30k');
    await waitFor(() => expect(chat).toHaveBeenCalledTimes(2));
    expect(chat.mock.calls[1][0].history[0]).toEqual({ role: 'user', text: 'PSA 8' });
    await waitFor(() => expect(screen.getAllByText('Se pasa de tu presupuesto')).toHaveLength(2));
    expect(screen.getAllByRole('link', { name: /Otra/ })[0]).not.toHaveTextContent('presupuesto');
    expect(await screen.findByRole('button', { name: 'Slabs PSA hasta $30.000' })).toBeInTheDocument();
  });

  it('muchos mensajes seguidos (429): lo explica', async () => {
    chat.mockRejectedValue(Object.assign(new Error('x'), { status: 429 }));
    open();
    await type('charizard');
    expect(await screen.findByText(/Esperá un minuto/)).toBeInTheDocument();
  });

  it('sin cupo de IA dice cuánto falta, ofrece WhatsApp y se puede seguir', async () => {
    chat.mockResolvedValue(answer({}, { used: false, available: false, remaining: 0, retry_after: 2520, reason: 'visitor' }));
    open();
    await type('¿cuál me conviene?');
    expect(await screen.findByText(/Vuelven en 42 minutos/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Seguir por WhatsApp' })).toHaveAttribute('href', expect.stringContaining('wa.me'));
    await type('pikachu');
    expect(chat).toHaveBeenCalledTimes(2);
  });

  it('no manda mensajes vacíos ni dos a la vez, y se puede detener', async () => {
    chat.mockImplementation((_, { signal }) => new Promise((_resolve, reject) => { signal.addEventListener('abort', () => reject(signal.reason)); }));
    open();
    await type('   ');
    expect(chat).not.toHaveBeenCalled();
    await type('charizard');
    await type('pikachu');
    expect(chat).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Detener la respuesta' }));
    expect(await screen.findByText(/Detuviste la respuesta/)).toBeInTheDocument();
  });

  it('lo que escribe la IA no se interpreta como HTML ni como link', async () => {
    chat.mockResolvedValue(answer({ text: '<img src=x onerror=alert(1)> https://malo.com', products: [], actions: [{ label: 'x', url: 'https://malo.com' }] }));
    const { container } = open();
    await type('hola');
    expect(await log().findByText('https://malo.com')).toBeInTheDocument();
    expect(container.querySelector('.assistant__log img, .assistant__log a')).toBeNull();
  });

  describe('mis claims', () => {
    const asks = { reply: { text: 'Decime el nombre y los últimos 4 números de tu celu.' }, ai: null, private: true, step: { name: '', number: '' } };
    const found = { reply: { text: 'Sí, encontré una claim del 29/12, pendiente de pago.', actions: [{ label: 'Ingresar o crear cuenta', url: '/cuenta/ingresar?next=/cuenta/vault' }] }, ai: null, private: true, step: null };
    const stored = () => sessionStorage.getItem('psc-assistant-v3') || '';

    it('pide los datos, lo aclara en el pie, y nada de eso se guarda ni se manda con la charla', async () => {
      chat.mockResolvedValueOnce(answer()).mockResolvedValueOnce(asks).mockResolvedValueOnce(found).mockResolvedValueOnce(answer());
      open();
      await type('charizard');
      await screen.findByRole('link', { name: /Charizard/ });
      await type('tengo claims?');
      expect(await screen.findByText(/Solo para buscar tus claims: no se guarda ni pasa por la IA/)).toBeInTheDocument();
      expect(screen.queryByText(/No pases datos personales/)).toBeNull();
      expect(field()).toHaveAttribute('placeholder', 'Ej: tomi3778');
      await type('tomi3778');
      expect(chat.mock.calls[2][0].claims).toEqual({ name: '', number: '' });
      expect(await screen.findByRole('link', { name: 'Ingresar o crear cuenta' })).toHaveAttribute('href', '/cuenta/ingresar?next=/cuenta/vault');
      expect(screen.getByText(/No pases datos personales/)).toBeInTheDocument();
      // En pantalla está; guardado o de contexto para lo próximo, no.
      expect(log().getByText('tomi3778')).toBeInTheDocument();
      await type('pikachu');
      await waitFor(() => expect(chat).toHaveBeenCalledTimes(4));
      expect(chat.mock.calls[3][0]).toMatchObject({ claims: null });
      expect(chat.mock.calls[3][0].history.map((m) => m.text)).toEqual(['charizard', reply.text]);
      await waitFor(() => expect(stored()).toContain('pikachu'));
      for (const secret of ['tomi', '3778', '29/12', 'claims?']) expect(stored()).not.toContain(secret);
    });

    it('con sesión dibuja cada claim con su estado, y al cambiar de cuenta se borra', async () => {
      const claim = { date: '2026-12-29', due_on: '2020-01-05', status: 'overdue', total: '7500.00', units: 2, rejected: false };
      chat.mockResolvedValue({ reply: { text: 'Tenés claims sin pagar.', claims: [claim, { ...claim, date: '2026-12-20', rejected: true }, { ...claim, status: 'paid', units: 1 }, { ...claim, status: 'raro' }] }, ai: null, private: true, step: null });
      const { rerender } = open({ userId: 'ash' });
      await type('debo algo?');
      const rows = await within(await screen.findByRole('list', { name: 'Tus claims' })).findAllByRole('listitem');
      expect(rows).toHaveLength(3);
      expect(rows[0]).toHaveTextContent(/Claim del 29\/12.*7\.500.*2 cartas · Venció el 05\/01.*Vencida/);
      expect(rows[1]).toHaveTextContent('Comprobante rechazado');
      expect(rows[2]).toHaveTextContent(/1 carta.*Abonada/);
      expect(rows[2]).not.toHaveTextContent('Venc');
      rerender(<AssistantChat open onClose={() => {}} userId={null} />);
      await waitFor(() => expect(screen.queryByRole('list', { name: 'Tus claims' })).toBeNull());
      expect(log().queryByText('debo algo?')).toBeNull();
    });
  });

  it('las opciones del saludo arrancan la charla; Escape cierra', async () => {
    chat.mockResolvedValue(answer());
    const onClose = vi.fn();
    open({ onClose });
    await userEvent.click(screen.getByRole('button', { name: 'Ver opciones para regalar' }));
    expect(log().getByText('certificada?')).toBeInTheDocument();
    expect(chat).not.toHaveBeenCalled();
    await type('60 lucas');
    expect(chat.mock.calls[0][0].history).toHaveLength(2);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('cerrar a mitad de camino no pierde la respuesta', async () => {
    let finish;
    chat.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const { rerender } = open();
    await type('charizard');
    rerender(<AssistantChat open={false} onClose={() => {}} />);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await act(async () => finish(answer()));
    rerender(<AssistantChat open onClose={() => {}} />);
    expect(await screen.findByRole('link', { name: /Charizard/ })).toBeInTheDocument();
  });
});
