import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CheckoutForm from '@/components/checkout/CheckoutForm';
import CheckoutResult from '@/components/checkout/CheckoutResult';
import { ApiError } from '@/services/http/ApiError';
import { createServices, setServicesForTesting } from '@/services/container';
import { useCartStore } from '@/store/cartStore';

const push = vi.fn();
let params = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => '/checkout',
  useSearchParams: () => params, // estable entre renders, como el de Next
}));
// La misma sesión en cada render, como el proveedor real.
vi.mock('@/components/auth/SessionProvider', () => {
  const session = { status: 'authenticated', user: { id: 'u', name: 'Ash Ketchum', email: 'ash@coast.com' }, profile: { phone: '2235555555' } };
  return { useSession: () => session };
});

let services;
beforeEach(() => {
  push.mockClear();
  params = new URLSearchParams();
  useCartStore.getState().clear();
  useCartStore.getState().setVault([{ id: 11, name: 'Charizard ex', date: '2026-12-20' }, { id: 12, name: 'Pikachu', date: '2026-12-13' }]);
  const base = createServices({ useMocks: true });
  services = {
    ...base,
    orders: { ...base.orders, savePendingCheckout: vi.fn(), placeOrder: vi.fn(async () => ({ next: { type: 'route', href: '/checkout/confirmacion?code=PSC-9&sincargo=1' } })) },
    shipping: { ...base.shipping, quote: vi.fn(base.shipping.quote) },
    customer: { ...base.customer, getAddresses: async () => [] },
  };
  setServicesForTesting(services);
});
const field = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.submit(document.querySelector('form'));

describe('checkout con cartas del vault', () => {
  it('retiro en persona: no pide medio de pago y confirma sin cobrar', async () => {
    render(<CheckoutForm />);
    expect(screen.getAllByText('Abonada').length).toBeGreaterThan(0);
    fireEvent.click(await screen.findByRole('radio', { name: /retiro en persona/i }));
    expect(screen.getByText(/no tenés que pagar nada más/i)).toBeInTheDocument();
    expect(document.querySelector('[name=payment_method]')).toBeNull();
    submit();
    await waitFor(() => expect(push).toHaveBeenCalledWith('/checkout/confirmacion?code=PSC-9&sincargo=1'));
    expect(services.orders.placeOrder.mock.calls[0][0].vault.map((card) => card.id)).toEqual([11, 12]);
    // Sin productos no hay carrito abandonado que recordar.
    expect(services.orders.savePendingCheckout).not.toHaveBeenCalled();
  });

  it('si una claim ya va en otro pedido, se saca y se recotiza con el resto', async () => {
    services.shipping.quote.mockRejectedValueOnce(new ApiError('Algunas cartas ya no están disponibles.', { status: 400, data: { code: 'vault_changed' } }));
    services.vault = { get: vi.fn(async () => ({ lots: [{ date: '2026-12-20', cards: [{ id: 11, status: 'in_order' }] }, { date: '2026-12-13', cards: [{ id: 12, status: 'available' }] }] })) };
    render(<CheckoutForm />);
    field(/código postal/i, '7600');
    field(/provincia/i, 'Buenos Aires');
    field(/ciudad/i, 'Mar del Plata');
    await waitFor(() => expect(services.shipping.quote).toHaveBeenCalledTimes(2), { timeout: 4000 });
    expect(services.shipping.quote.mock.calls[1][0].vault.map((card) => card.id)).toEqual([12]);
    expect(services.vault.get).toHaveBeenCalled();
  });

  it('la confirmación sin cargo no le pregunta a Mercado Pago y vacía el carrito', async () => {
    params = new URLSearchParams('code=PSC-9&sincargo=1');
    services.orders.verifyPayment = vi.fn();
    render(<CheckoutResult variant="success" />);
    expect(await screen.findByText('PSC-9')).toBeInTheDocument();
    expect(screen.getByText(/listas para retirar/i)).toBeInTheDocument();
    expect(services.orders.verifyPayment).not.toHaveBeenCalled();
    expect(useCartStore.getState().vault).toEqual([]);
  });
});
