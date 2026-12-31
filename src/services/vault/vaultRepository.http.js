import { CUSTOMER_TOKEN_HEADER } from '../customer/customerRepository.http';

/**
 * Vault del comprador contra Django (apps/claims). Siempre con sesión.
 *   get()                              → { handles: ['tomi3778'], lots: [{ id, date, due_on, status, total, rejection, pay_to, cards }], payments }
 *                                        pay_to: { key, alias, cbu, holder, bank, cuit }, a dónde se paga esa claim
 *   sendReceipt(lotIds, token, payTo, amount) → el vault ya actualizado. payTo: la `key` de la cuenta que vio.
 *                                        amount: el total que vio, '1000.00'
 *   getReceipt(id)                     → el archivo de un comprobante suyo (Blob)
 */
export function createHttpVaultRepository(http, { getCustomerToken = async () => null } = {}) {
  const headers = async () => {
    const token = await getCustomerToken();
    return token ? { [CUSTOMER_TOKEN_HEADER]: token } : {};
  };
  return {
    get: async () => http.get('/vault/', { headers: await headers(), cache: 'no-store' }),
    sendReceipt: async (lotIds, receiptToken, payTo = '', amount) =>
      http.post('/vault/receipt/', { lot_ids: lotIds, receipt_token: receiptToken, pay_to: payTo, amount }, { headers: await headers() }),
    getReceipt: async (id) => http.get(`/vault/receipts/${id}/`, { headers: { ...await headers(), Accept: '*/*' }, cache: 'no-store', as: 'blob' }),
  };
}
