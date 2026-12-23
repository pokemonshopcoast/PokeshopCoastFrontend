import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import VaultSection from '@/components/vault/VaultSection';
import VaultTeaser from '@/components/vault/VaultTeaser';
import VaultSuggestion from '@/components/vault/VaultSuggestion';
import CartPageContent from '@/components/cart/CartPageContent';
import { SessionProvider } from '@/components/auth/SessionProvider';
import { createServices, setServicesForTesting } from '@/services/container';
import { createMockVaultRepository, MOCK_VAULT } from '@/services/vault/vaultRepository.mock';
import { useCartStore } from '@/store/cartStore';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function () { this.open = true; });
  HTMLDialogElement.prototype.close = vi.fn(function () { this.open = false; });
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = () => {};
});

const session = (event, user) => ({
  auth: { enabled: true, onChange: (cb) => { cb(event, user && { accessToken: 't', user }); return () => {}; }, signOut: vi.fn() },
  customer: { syncSession: async () => ({}) },
});
const logged = (children) => render(<SessionProvider services={session('SIGNED_IN', { id: 'u', email: 'ash@coast.com' })}>{children}</SessionProvider>);

function use(vault = createMockVaultRepository()) {
  const services = { ...createServices({ useMocks: true }), vault };
  setServicesForTesting(services);
  return services;
}
const selection = () => useCartStore.getState().vault.map((card) => card.id);

beforeEach(() => {
  useCartStore.getState().clear();
  use();
});

describe('<VaultSection />', () => {
  it('muestra lo que falta pagar, lo que se puede mandar y lo que salió', async () => {
    render(<VaultSection />);
    expect(await screen.findByRole('button', { name: 'Pagar $15.000' })).toBeInTheDocument();
    expect(screen.getByText('Claim del 20/12')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Charizard ex' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: /lugia/i })).toHaveAttribute('href', '/cuenta/pedidos/PSC-1');
    // Lo impago no se puede elegir para mandar.
    expect(screen.queryByRole('button', { name: 'Mew ex' })).toBeNull();
  });

  it('un toque suma la carta al envío; «Elegir todas» las marca y las saca', async () => {
    render(<VaultSection />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pikachu' }));
    expect(selection()).toEqual([12]);
    const bar = screen.getByRole('status');
    expect(within(bar).getByRole('link', { name: 'Elegir envío' })).toHaveAttribute('href', '/checkout');
    expect(within(bar).getByRole('link', { name: 'Sumar productos' })).toHaveAttribute('href', '/tienda');
    const all = screen.getByRole('checkbox', { name: 'Elegir todas' });
    expect(all.indeterminate).toBe(true);
    fireEvent.click(all);
    expect(selection()).toEqual([11, 12]);
    expect(all).toBeChecked();
    fireEvent.click(all);
    expect(selection()).toEqual([]);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('si la foto no carga, queda el nombre de la carta', async () => {
    const card = { id: 1, name: 'Mew ex', detail: '', image_url: 'https://x.test/rota.webp', price: '1', status: 'available', order_code: '' };
    use(createMockVaultRepository({ lots: [{ ...MOCK_VAULT.lots[2], cards: [card] }] }));
    render(<VaultSection />);
    const button = await screen.findByRole('button', { name: 'Mew ex' });
    fireEvent.error(button.querySelector('img'));
    expect(button.querySelector('img')).toBeNull();
    expect(within(button).getAllByText('Mew ex')).toHaveLength(2);
  });

  it('marca claims enteros, varios juntos, o carta por carta', async () => {
    const paid = MOCK_VAULT.lots[2];
    const newer = { ...paid, id: 9, date: '2026-12-18', cards: [{ ...paid.cards[0], id: 91, name: 'Mewtwo' }, { ...paid.cards[0], id: 92, name: 'Gengar' }] };
    use(createMockVaultRepository({ lots: [paid, newer] }));
    render(<VaultSection />);
    const checks = await screen.findAllByRole('checkbox', { name: /^Elegir claim/ });
    expect(checks.map((check) => check.getAttribute('aria-label'))).toEqual(['Elegir claim del 18/12', 'Elegir claim del 06/12']);
    // Con varios vienen cerrados: se marcan sin abrirlos.
    expect(screen.queryByRole('button', { name: 'Pikachu' })).toBeNull();
    fireEvent.click(checks[0]);
    fireEvent.click(checks[1]);
    expect(selection()).toEqual([91, 92, 11, 12]);
    fireEvent.click(checks[0]);
    fireEvent.click(screen.getByRole('button', { name: /Claim del 06\/12/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Pikachu' }));
    expect(selection()).toEqual([11]);
    expect(checks[1].indeterminate).toBe(true);
    expect(screen.getByText('Van 1 de 2')).toBeInTheDocument();
  });

  it('destilda lo que paga después y el total acompaña', async () => {
    render(<VaultSection />);
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Elegir claim del 13/12' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pagar $10.000' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('checkbox', { name: /13\/12/ })).not.toBeChecked();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Volver' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Elegir claim del 20/12' }));
    expect(screen.getByRole('button', { name: 'Elegí qué pagar' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Pagar todos juntos' }));
    expect(screen.getByRole('button', { name: 'Pagar $15.000' })).toBeEnabled();
  });

  it('dice con qué nombre claimea', async () => {
    use(createMockVaultRepository({ ...MOCK_VAULT, handles: ['tomi3778', 'tomas3778'] }));
    render(<VaultSection />);
    expect(await screen.findByText('tomi3778 y tomas3778')).toBeInTheDocument();
  });

  it('una carta elegida que ya salió en otro pedido se saca sola', async () => {
    useCartStore.getState().setVault([{ id: 12, name: 'Pikachu' }, { id: 13, name: 'Lugia' }]);
    render(<VaultSection />);
    await waitFor(() => expect(selection()).toEqual([12]));
  });

  it('paga los días que elige con un solo comprobante y el estado cambia en el momento', async () => {
    const services = use();
    const sendReceipt = vi.spyOn(services.vault, 'sendReceipt');
    services.orders.uploadReceipt = vi.fn(async () => ({ token: 'rcpt-1' }));
    render(<VaultSection />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pagar $15.000' }));
    const dialog = screen.getByRole('dialog');
    const send = within(dialog).getByRole('button', { name: 'Enviar comprobante' });
    expect(send).toBeDisabled();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: /13\/12/ }));
    fireEvent.change(dialog.querySelector('input[type=file]'), { target: { files: [new File(['x'], 'c.pdf', { type: 'application/pdf' })] } });
    await waitFor(() => expect(send).toBeEnabled());
    fireEvent.click(send);
    expect(await within(dialog).findByText('¡Gracias! Ya lo recibimos')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Volver a mi vault' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sendReceipt).toHaveBeenCalledWith([3], 'rcpt-1');
    expect(screen.getByText('En revisión')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pagar $5.000' })).toBeInTheDocument();
  });

  it('si falla el envío, no se pierde lo cargado y se puede reintentar', async () => {
    const services = use({ get: async () => MOCK_VAULT, sendReceipt: async () => { throw new Error('Sin conexión'); } });
    services.orders.uploadReceipt = async () => ({ token: 'rcpt-1' });
    render(<VaultSection />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pagar $15.000' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(dialog.querySelector('input[type=file]'), { target: { files: [new File(['x'], 'c.pdf', { type: 'application/pdf' })] } });
    const send = within(dialog).getByRole('button', { name: 'Enviar comprobante' });
    await waitFor(() => expect(send).toBeEnabled());
    fireEvent.click(send);
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Enviar comprobante' })).toBeEnabled());
    expect(within(dialog).getByText('Comprobante recibido')).toBeInTheDocument();
  });

  it('vacío invita a escribir, y un error se puede reintentar', async () => {
    use(createMockVaultRepository({ lots: [] }));
    const { unmount } = render(<VaultSection />);
    expect(await screen.findByText('Todavía no tenés cartas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cargar mi celu' })).toHaveAttribute('href', '/cuenta/perfil');
    unmount();
    const get = vi.fn().mockRejectedValueOnce(new Error('Se cortó')).mockResolvedValue(MOCK_VAULT);
    use({ get });
    render(<VaultSection />);
    expect(await screen.findByText('Se cortó')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Listas para mandar')).toBeInTheDocument();
  });
});

describe('vault en el resto del sitio', () => {
  it('el resumen de la cuenta lo muestra solo si hay cartas', async () => {
    const { unmount } = render(<VaultTeaser />);
    expect(await screen.findByText('Tu vault: 5 cartas')).toBeInTheDocument();
    expect(screen.getByText('Te faltan pagar $15.000')).toBeInTheDocument();
    unmount();
    use(createMockVaultRepository({ lots: [] }));
    const { container } = render(<VaultTeaser />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it('el carrito con solo cartas del vault no está vacío y se pueden sacar', () => {
    useCartStore.getState().setVault([{ id: 11, name: 'Charizard ex' }]);
    logged(<CartPageContent />);
    expect(screen.getByText('Ya pagada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Finalizar compra' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'No mandar Charizard ex' }));
    expect(screen.getByText('Todavía no agregaste nada.')).toBeInTheDocument();
  });

  it('sugiere sumar todo el vault al envío y desaparece cuando ya está', async () => {
    useCartStore.getState().setVault([{ id: 11, name: 'Charizard ex' }]);
    logged(<VaultSuggestion />);
    expect(await screen.findByText('Tenés 1 carta más en tu vault')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sumar todas' }));
    expect(selection()).toEqual([11, 12]);
    expect(screen.queryByText(/en tu vault/)).toBeNull();
  });

  it('sin sesión o con el carrito cerrado no consulta nada', async () => {
    const services = use();
    const get = vi.spyOn(services.vault, 'get');
    render(<SessionProvider services={session('SIGNED_OUT', null)}><VaultSuggestion /></SessionProvider>);
    logged(<VaultSuggestion active={false} />);
    await act(async () => {});
    expect(get).not.toHaveBeenCalled();
  });

  it('al cerrar sesión las cartas salen del carrito y los productos quedan', async () => {
    useCartStore.setState({ items: [{ id: 1, quantity: 1, final_price: 10 }], vault: [{ id: 11, name: 'Charizard ex' }] });
    const auth = { enabled: true, onChange: (cb) => { cb('SIGNED_OUT', null); return () => {}; }, signOut: vi.fn() };
    render(<SessionProvider services={{ auth, customer: {} }}>x</SessionProvider>);
    await waitFor(() => expect(selection()).toEqual([]));
    expect(useCartStore.getState().items).toHaveLength(1);
  });
});
