import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AssistantChat from '@/components/layout/AssistantChat';

const ask = vi.fn();
vi.mock('@/services/container', () => ({ getServices: () => ({ assistant: { ask } }) }));

const reply = {
  intent: 'product',
  text: 'Resultados para “Charizard”:',
  products: [{ name: 'Charizard 004/102', href: '/tienda/charizard', price: 1201260, image: '', badge: 'NM', discount: 0 }],
  related: false,
  actions: [{ label: 'Ver todos', url: '/tienda?search=charizard', kind: 'link' }],
  chips: [],
};

beforeEach(() => {
  ask.mockReset();
  sessionStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  Element.prototype.scrollTo = vi.fn();
});

const type = async (text) => {
  await userEvent.type(screen.getByLabelText('Escribí qué buscás'), `${text}{Enter}`);
};

describe('chat del asistente', () => {
  it('pregunta, muestra el producto con su link y limpia el campo', async () => {
    ask.mockResolvedValue(reply);
    render(<AssistantChat onClose={() => {}} />);
    await type('charizard');
    expect(await screen.findByText(reply.text)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Charizard 004\/102/ })).toHaveAttribute('href', '/tienda/charizard');
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute('href', '/tienda?search=charizard');
    expect(screen.getByLabelText('Escribí qué buscás')).toHaveValue('');
  });

  it('si el backend falla, avisa y se puede volver a preguntar', async () => {
    ask.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 })).mockResolvedValueOnce(reply);
    render(<AssistantChat onClose={() => {}} />);
    await type('charizard');
    expect(await screen.findByText(/No pudimos procesar tu consulta/)).toBeInTheDocument();
    await type('charizard');
    expect(await screen.findByText(reply.text)).toBeInTheDocument();
  });

  it('límite de consultas (429): lo explica', async () => {
    ask.mockRejectedValue(Object.assign(new Error('x'), { status: 429 }));
    render(<AssistantChat onClose={() => {}} />);
    await type('charizard');
    expect(await screen.findByText(/Esperá un minuto/)).toBeInTheDocument();
  });

  it('no manda mensajes vacíos ni dos a la vez', async () => {
    ask.mockReturnValue(new Promise(() => {}));
    render(<AssistantChat onClose={() => {}} />);
    await type('   ');
    expect(ask).not.toHaveBeenCalled();
    await type('charizard');
    await type('pikachu');
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('los atajos preguntan y Escape cierra', async () => {
    ask.mockResolvedValue(reply);
    const onClose = vi.fn();
    render(<AssistantChat onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Envíos' }));
    await waitFor(() => expect(ask).toHaveBeenCalledWith('Envíos', expect.anything()));
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
