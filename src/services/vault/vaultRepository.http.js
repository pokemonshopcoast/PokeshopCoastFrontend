import { CUSTOMER_TOKEN_HEADER } from '../customer/customerRepository.http';

/**
 * Vault del comprador contra Django (apps/claims). Siempre con sesión.
 *   get()                         → { handles: ['tomi3778'], lots: [{ id, date, due_on, status, total, cards }] }
 *   sendReceipt(lotIds, token)    → el vault ya actualizado
 */
export function createHttpVaultRepository(http, { getCustomerToken = async () => null } = {}) {
  const headers = async () => {
    const token = await getCustomerToken();
    return token ? { [CUSTOMER_TOKEN_HEADER]: token } : {};
  };
  return {
    get: async () => http.get('/vault/', { headers: await headers(), cache: 'no-store' }),
    sendReceipt: async (lotIds, receiptToken) =>
      http.post('/vault/receipt/', { lot_ids: lotIds, receipt_token: receiptToken }, { headers: await headers() }),
  };
}
