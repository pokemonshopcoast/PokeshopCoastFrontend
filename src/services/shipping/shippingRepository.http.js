import { toQuery } from '../http/httpClient';
import { CUSTOMER_TOKEN_HEADER } from '../customer/customerRepository.http';

/**
 * Envíos contra Django (apps/shipping).
 *   quote({ items, vault, zip, province, city, street, number }) → { options: [...] }
 *     con cartas del vault viaja el token: son de una cuenta
 *   branches(carrier, zip) → [{ code, name, address, city, distance_km }]
 */
export function createHttpShippingRepository(http, { getCustomerToken = async () => null } = {}) {
  const forVault = async (vault) => {
    if (!vault.length) return { body: {}, options: {} };
    const token = await getCustomerToken();
    return { body: { vault_cards: vault.map((card) => card.id) }, options: token ? { headers: { [CUSTOMER_TOKEN_HEADER]: token } } : {} };
  };
  return {
    quote: async ({ items, vault = [], zip, province, city, street = '', number = '' }, { signal } = {}) => {
      const { body, options } = await forVault(vault);
      return http.post('/shipping/quote/', {
        items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
        zip, province, city, street, number, ...body,
      }, { signal, cache: 'no-store', ...options });
    },
    branches: async (carrier, zip) => (await http.get(`/shipping/branches/${toQuery({ carrier, zip })}`, { cache: 'no-store' }))?.branches || [],
  };
}
