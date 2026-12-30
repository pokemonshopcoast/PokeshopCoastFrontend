import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BotLauncher from '@/components/assistant/BotLauncher';

vi.mock('@/services/container', () => ({ getServices: () => ({ assistant: { chat: vi.fn() } }) }));

vi.mock('@/components/auth/SessionProvider', () => ({ useSession: () => ({ user: null }) }));

beforeEach(() => {
  sessionStorage.clear();
  window.matchMedia = vi.fn((query) => ({ matches: query.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollTo = vi.fn();
});

describe('botón del asistente', () => {
  it('con el chat abierto hay un solo personaje, el del encabezado, y el botón cierra', async () => {
    const { container } = render(<BotLauncher />);
    const button = screen.getByRole('button', { name: 'Abrir el asistente de PokeShop' });
    await userEvent.click(button);
    const panel = await screen.findByRole('dialog');

    expect(panel.querySelectorAll('.sprite--bicho')).toHaveLength(1);
    expect(panel.querySelector('.assistant__head .sprite--bicho')).not.toBeNull();
    // El del botón queda oculto por CSS con is-chat, sin salir de su contenedor.
    expect(container.querySelector('.bot-float')).toHaveClass('is-chat');
    expect(container.querySelectorAll('.bot-float .sprite--bicho:not(.bot-float__bicho *)')).toHaveLength(0);

    expect(button).toHaveAccessibleName('Cerrar el asistente');
    await userEvent.click(button);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(container.querySelector('.bot-float')).not.toHaveClass('is-chat');
  });
});
