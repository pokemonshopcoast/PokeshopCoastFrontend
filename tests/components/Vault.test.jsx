import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import VaultSection from '@/components/vault/VaultSection';
import VaultTeaser from '@/components/vault/VaultTeaser';
import ShipmentStrip from '@/components/vault/ShipmentStrip';
import VaultSuggestion from '@/components/vault/VaultSuggestion';
import CartPageContent from '@/components/cart/CartPageContent';
import { SessionProvider } from '@/components/auth/SessionProvider';
import { createServices, setServicesForTesting } from '@/services/container';
import { ApiError } from '@/services/http/ApiError';
import { createMockVaultRepository, MOCK_ACCOUNT, MOCK_VAULT } from '@/services/vault/vaultRepository.mock';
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

const use = createWith;
function createWith(vault = createMockVaultRepository()) {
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
  it('muestra lo pendiente, lo abonado y lo enviado', async () => {
    render(<VaultSection />);
    expect(await screen.findByRole('button', { name: 'Pagar $15.000' })).toBeInTheDocument();
    expect(screen.getByText('Claim del 20/12')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tus claims abonadas' })).toBeInTheDocument();
    // Lo impago no se puede elegir para enviar.
    expect(within(screen.getByRole('region', { name: 'Tus claims abonadas' })).getAllByRole('checkbox')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Claims enviadas/ }));
    const sent = screen.getByRole('listitem', { name: 'Claim del 29/11' });
    fireEvent.click(within(sent).getByRole('button'));
    expect(within(sent).getByRole('link', { name: 'Ver pedido' })).toHaveAttribute('href', '/cuenta/pedidos/PSC-1');
  });

  it('una claim se elige entera: abrirla muestra las cartas pero no deja elegir de a una', async () => {
    render(<VaultSection />);
    const claim = await screen.findByRole('listitem', { name: 'Claim del 06/12' });
    fireEvent.click(within(claim).getByRole('button', { name: /Claim del 06\/12/ }));
    expect(within(claim).getAllByText('Pikachu').length).toBeGreaterThan(0);
    expect(within(claim).getAllByRole('button')).toHaveLength(1);
    expect(within(claim).getAllByRole('checkbox')).toHaveLength(1);
    fireEvent.click(within(claim).getByRole('checkbox'));
    expect(selection()).toEqual([11, 12]);
    const bar = screen.getByRole('status');
    expect(bar).toHaveTextContent('1 claim · 2 cartas');
    expect(within(bar).getByRole('link', { name: 'Elegir envío' })).toHaveAttribute('href', '/checkout');
    expect(within(bar).getByRole('link', { name: 'Sumar productos' })).toHaveAttribute('href', '/tienda');
    fireEvent.click(within(claim).getByRole('checkbox'));
    expect(selection()).toEqual([]);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('si la foto no carga, queda el nombre de la carta', async () => {
    const card = { id: 1, name: 'Mew ex', detail: '', image_url: 'https://x.test/rota.webp', price: '1', status: 'available', order_code: '' };
    use(createMockVaultRepository({ lots: [{ ...MOCK_VAULT.lots[2], cards: [card] }] }));
    render(<VaultSection />);
    fireEvent.click(await screen.findByRole('button', { name: /Claim del 06\/12/ }));
    const item = screen.getByText('Mew ex').closest('li');
    fireEvent.error(item.querySelector('img'));
    expect(item.querySelector('img')).toBeNull();
    expect(within(item).getByText('Mew ex')).toBeInTheDocument();
  });

  it('suma productos al envío sin salir del vault', async () => {
    render(<VaultSection />);
    const check = await screen.findByRole('checkbox', { name: 'Seleccionar la claim del 06/12' });
    expect(screen.queryByText('Sumá productos a este envío')).toBeNull();
    fireEvent.click(check);
    const rail = await screen.findByRole('region', { name: 'Sumá productos a este envío' });
    fireEvent.click(within(rail).getAllByRole('button', { name: /al envío$/ })[0]);
    expect(screen.getByRole('status')).toHaveTextContent('1 claim · 2 cartas · 1 producto');
    fireEvent.click(within(rail).getByRole('button', { name: /^Quitar/ }));
    expect(useCartStore.getState().items).toEqual([]);
    expect(selection()).toEqual([11, 12]);
  });

  it('junta varias claims en un envío', async () => {
    const paid = MOCK_VAULT.lots[2];
    const newer = { ...paid, id: 9, date: '2026-12-18', cards: [{ ...paid.cards[0], id: 91, name: 'Mewtwo' }, { ...paid.cards[0], id: 92, name: 'Gengar' }] };
    use(createMockVaultRepository({ lots: [paid, newer] }));
    render(<VaultSection />);
    const checks = await screen.findAllByRole('checkbox', { name: /^Seleccionar la claim/ });
    expect(checks.map((check) => check.getAttribute('aria-label'))).toEqual(['Seleccionar la claim del 18/12', 'Seleccionar la claim del 06/12']);
    fireEvent.click(checks[0]);
    const all = screen.getByRole('checkbox', { name: 'Seleccionar todas' });
    await waitFor(() => expect(all.indeterminate).toBe(true));
    fireEvent.click(all);
    expect(selection()).toEqual([91, 92, 11, 12]);
    expect(screen.getByRole('status')).toHaveTextContent('2 claims · 4 cartas');
    fireEvent.click(checks[0]);
    expect(selection()).toEqual([11, 12]);
  });

  it('destilda lo que paga después y el total acompaña', async () => {
    render(<VaultSection />);
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Seleccionar la claim del 13/12' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pagar $10.000' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('checkbox', { name: /13\/12/ })).not.toBeChecked();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Volver' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar la claim del 20/12' }));
    expect(screen.getByRole('button', { name: 'Seleccioná una claim' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar todas' }));
    expect(screen.getByRole('button', { name: 'Pagar $15.000' })).toBeEnabled();
  });

  it('lo elegido se pone al día: sale lo que ya va en otro pedido y cada claim queda completa', async () => {
    useCartStore.getState().setVault([{ id: 12, name: 'Pikachu' }, { id: 13, name: 'Lugia' }]);
    render(<VaultSection />);
    await waitFor(() => expect(selection()).toEqual([11, 12]));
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
    expect(sendReceipt).toHaveBeenCalledWith([3], 'rcpt-1', MOCK_ACCOUNT.key, '10000.00');
    expect(within(screen.getByRole('listitem', { name: 'Claim del 20/12' })).getByText('En revisión')).toBeInTheDocument();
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
    expect(screen.getByRole('link', { name: 'Cargar mi celular' })).toHaveAttribute('href', '/cuenta/perfil');
    unmount();
    const get = vi.fn().mockRejectedValueOnce(new Error('Se cortó')).mockResolvedValue(MOCK_VAULT);
    use({ get });
    render(<VaultSection />);
    expect(await screen.findByText('Se cortó')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Tus claims abonadas')).toBeInTheDocument();
  });
});

describe('pagar claims de distintas cuentas', () => {
  const account = (alias) => ({ key: `${alias}|`, alias, cbu: '', holder: `Titular ${alias}`, bank: 'Banco Demo', cuit: '' });
  const owed = (id, date, total, alias, extra) => ({
    id, date, due_on: '2026-12-27', status: 'pending', total: `${total}.00`, has_receipt: false, rejection: '', pay_to: alias ? account(alias) : null,
    cards: [{ id: id * 10, name: `Carta ${id}`, detail: '', image_url: '', price: `${total}.00`, status: 'pending', order_code: '' }], ...extra,
  });
  const pdf = new File(['x'], 'c.pdf', { type: 'application/pdf' });
  const column = (dialog, name) => within(dialog).getByRole('region', { name });
  const upload = async (area) => {
    fireEvent.change(area.querySelector('input[type=file]'), { target: { files: [pdf] } });
    await waitFor(() => expect(within(area).getByRole('button', { name: 'Enviar comprobante' })).toBeEnabled());
  };
  async function openWith(lots, repository = createMockVaultRepository({ lots })) {
    const services = createWith(repository);
    let count = 0;
    services.orders.uploadReceipt = async () => ({ token: `rcpt-${++count}` });
    render(<VaultSection />);
    fireEvent.click(await screen.findByRole('button', { name: /^Pagar/ }));
    return { dialog: screen.getByRole('dialog'), sendReceipt: vi.spyOn(services.vault, 'sendReceipt') };
  }

  it('cada claim dice a dónde se paga, con los datos para copiar y el monto', async () => {
    use(createMockVaultRepository({ lots: [owed(1, '2026-12-20', 10000, 'ALIAS.UNO', { rejection: 'No se lee.' })] }));
    render(<VaultSection />);
    const row = await screen.findByRole('listitem', { name: 'Claim del 20/12' });
    expect(row).toHaveTextContent('Transferí a ALIAS.UNO');
    expect(row).toHaveTextContent('Rechazamos tu comprobante: No se lee. Podés mandar otro.');
    fireEvent.click(within(row).getByRole('button'));
    const data = within(row).getByRole('region', { name: 'Datos para transferir' });
    expect(data).toHaveTextContent('Monto exacto $10.000');
    expect(data).toHaveTextContent('Titular ALIAS.UNO');
    expect(within(data).getByRole('button', { name: 'Copiar Alias' })).toBeInTheDocument();
  });

  it('dos claims de la misma cuenta son una sola transferencia', async () => {
    const { dialog, sendReceipt } = await openWith([owed(1, '2026-12-20', 10000, 'ALIAS.UNO'), owed(2, '2026-12-13', 5000, 'ALIAS.UNO')]);
    expect(within(dialog).queryByText(/transferencias/)).toBeNull();
    expect(column(dialog, 'Tu pago')).toHaveTextContent('$15.000');
    await upload(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enviar comprobante' }));
    await within(dialog).findByText('¡Gracias! Ya lo recibimos');
    expect(sendReceipt).toHaveBeenCalledWith([1, 2], 'rcpt-1', 'ALIAS.UNO|', '15000.00');
  });

  it('dos cuentas: una columna cada una, y se puede mandar una ahora y la otra después', async () => {
    const { dialog, sendReceipt } = await openWith([owed(1, '2026-12-20', 10000, 'ALIAS.UNO'), owed(2, '2026-12-13', 5000, 'ALIAS.DOS'), owed(3, '2026-12-06', 2000, 'ALIAS.UNO')]);
    expect(within(dialog).getByText('Tenés claims de distintos momentos: son 2 transferencias.')).toBeInTheDocument();
    const [first, second] = [column(dialog, 'Pago 1 de 2'), column(dialog, 'Pago 2 de 2')];
    expect(first).toHaveTextContent('Claim del 20/12');
    expect(first).toHaveTextContent('Claim del 06/12');
    expect(first).toHaveTextContent('Total a transferir$12.000');
    expect(second).toHaveTextContent('Total a transferir$5.000');
    expect(second).toHaveTextContent('ALIAS.DOS');
    await upload(second);
    expect(within(first).getByRole('button', { name: 'Enviar comprobante' })).toBeDisabled();
    fireEvent.click(within(second).getByRole('button', { name: 'Enviar comprobante' }));
    expect(await within(dialog).findByText('Pago 2 de 2: comprobante enviado')).toBeInTheDocument();
    expect(sendReceipt).toHaveBeenCalledWith([2], 'rcpt-1', 'ALIAS.DOS|', '5000.00');
    expect(within(dialog).getByText('Recibimos 1 claim. Te falta 1 transferencia.')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    // Lo que mandó queda, y lo otro se sigue pudiendo pagar.
    expect(screen.getByRole('listitem', { name: 'Comprobante de $5.000' })).toHaveTextContent('En revisión');
    fireEvent.click(screen.getByRole('button', { name: 'Pagar $12.000' }));
    expect(column(screen.getByRole('dialog'), 'Tu pago')).toHaveTextContent('ALIAS.UNO');
  });

  it('tres cuentas: termina recién cuando mandó los tres', async () => {
    const { dialog, sendReceipt } = await openWith([owed(1, '2026-12-20', 10000, 'ALIAS.UNO'), owed(2, '2026-12-13', 5000, 'ALIAS.DOS'), owed(3, '2026-12-06', 2000, 'ALIAS.TRES')]);
    for (const step of ['Pago 1 de 3', 'Pago 2 de 3', 'Pago 3 de 3']) {
      expect(within(dialog).queryByText(/^¡Gracias!/)).toBeNull();
      const area = column(dialog, step);
      await upload(area);
      fireEvent.click(within(area).getByRole('button', { name: 'Enviar comprobante' }));
      await waitFor(() => expect(within(dialog).queryByRole('region', { name: step })).toBeNull());
    }
    expect(within(dialog).getByText('¡Gracias! Ya los recibimos')).toBeInTheDocument();
    expect(sendReceipt).toHaveBeenCalledTimes(3);
  });

  it('un doble clic manda uno solo, y avisa si se va sin mandar lo que subió', async () => {
    const { dialog, sendReceipt } = await openWith([owed(1, '2026-12-20', 10000, 'ALIAS.UNO'), owed(2, '2026-12-13', 5000, 'ALIAS.DOS')]);
    const first = column(dialog, 'Pago 1 de 2');
    await upload(first);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Volver' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Te falta enviar un comprobante');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Seguir acá' }));
    const send = within(first).getByRole('button', { name: 'Enviar comprobante' });
    fireEvent.click(send);
    fireEvent.click(send);
    await within(dialog).findByText('Pago 1 de 2: comprobante enviado');
    expect(sendReceipt).toHaveBeenCalledTimes(1);
  });

  it('si la tienda cambió la cuenta mientras pagaba, muestra la nueva', async () => {
    const [one, two] = [owed(1, '2026-12-20', 10000, 'ALIAS.UNO'), owed(2, '2026-12-13', 5000, 'ALIAS.DOS')];
    const get = vi.fn().mockResolvedValueOnce({ lots: [one, two] }).mockResolvedValue({ lots: [one, { ...two, pay_to: account('ALIAS.UNO') }] });
    const { dialog } = await openWith(null, { get, sendReceipt: async () => { throw new ApiError('Cambió la cuenta', { status: 409 }); } });
    const first = column(dialog, 'Pago 1 de 2');
    await upload(first);
    fireEvent.click(within(first).getByRole('button', { name: 'Enviar comprobante' }));
    await waitFor(() => expect(column(dialog, 'Tu pago')).toHaveTextContent('$15.000'));
    expect(within(dialog).getByText('Comprobante recibido')).toBeInTheDocument();
  });

  it('manda el total que vio al subir el comprobante, aunque después le carguen otra carta', async () => {
    const one = owed(1, '2026-12-20', 1000, 'ALIAS.UNO');
    const get = vi.fn().mockResolvedValueOnce({ lots: [one] }).mockResolvedValue({ lots: [{ ...one, total: '91000.00' }] });
    const repository = { get, sendReceipt: async () => { throw new ApiError('Probá de nuevo', { status: 409 }); } };
    const { dialog, sendReceipt } = await openWith(null, repository);
    await upload(dialog);
    const send = () => within(dialog).getByRole('button', { name: 'Enviar comprobante' });
    fireEvent.click(send());
    await waitFor(() => expect(column(dialog, 'Tu pago')).toHaveTextContent('$91.000'));
    await waitFor(() => expect(send()).toBeEnabled());
    fireEvent.click(send());
    await waitFor(() => expect(sendReceipt).toHaveBeenCalledTimes(2));
    expect(sendReceipt.mock.calls.map(([, , , amount]) => amount)).toEqual(['1000.00', '1000.00']);
  });

  it('sin cuentas cargadas, los datos se piden por WhatsApp', async () => {
    const { dialog } = await openWith([owed(1, '2026-12-20', 10000, null)]);
    expect(within(dialog).getByRole('link', { name: 'Pedir los datos' })).toBeInTheDocument();
  });
});

describe('vault en el resto del sitio', () => {
  it('la tienda recuerda el envío que está armando, y sin claims no muestra nada', () => {
    const { container, rerender } = render(<ShipmentStrip />);
    expect(container).toBeEmptyDOMElement();
    act(() => useCartStore.getState().setVault([{ id: 11, name: 'Mew', date: '2026-12-06' }]));
    rerender(<ShipmentStrip />);
    expect(screen.getByText('1 claim · 1 carta')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Elegir envío' })).toHaveAttribute('href', '/checkout');
  });

  it('el resumen de la cuenta lo muestra solo si hay cartas', async () => {
    const { unmount } = render(<VaultTeaser />);
    expect(await screen.findByText('Tu vault: 5 cartas')).toBeInTheDocument();
    expect(screen.getByText('Tenés $15.000 pendientes de pago')).toBeInTheDocument();
    unmount();
    use(createMockVaultRepository({ lots: [] }));
    const { container } = render(<VaultTeaser />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it('el carrito con solo cartas del vault no está vacío y se pueden sacar', () => {
    useCartStore.getState().setVault([{ id: 11, name: 'Charizard ex', date: '2026-12-06' }, { id: 12, name: 'Pikachu', date: '2026-12-06' }]);
    logged(<CartPageContent />);
    expect(screen.getByText('Claim del 06/12')).toBeInTheDocument();
    expect(screen.getByText('2 cartas: Charizard ex, Pikachu')).toBeInTheDocument();
    expect(screen.getByText('Abonada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Finalizar compra' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Quitar la claim del 06/12' }));
    expect(screen.getByText('Todavía no agregaste nada.')).toBeInTheDocument();
  });

  it('sugiere incluir las claims abonadas y desaparece cuando ya están', async () => {
    logged(<VaultSuggestion />);
    expect(await screen.findByText('Tenés 1 claim sin enviar')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Incluir' }));
    expect(selection()).toEqual([11, 12]);
    expect(screen.queryByText(/sin enviar/)).toBeNull();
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
