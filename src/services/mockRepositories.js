/**
 * Repositorios en memoria: solo para los tests y NEXT_PUBLIC_TMP_MOCKS=1. En el build de la
 * tienda next.config.mjs los reemplaza por un módulo vacío, así ningún celular los baja.
 */
import { createMockCatalogRepository } from './catalog/catalogRepository.mock';
import { createMockOrderRepository } from './orders/orderRepository.mock';
import { createMockCustomerRepository } from './customer/customerRepository.mock';
import { createMockEngagementRepository } from './engagement/engagementRepository.http';
import { createMockShippingRepository } from './shipping/shippingRepository.mock';
import { createMockVaultRepository } from './vault/vaultRepository.mock';
import { createMockSeoRepository } from './seo/seoRepository.http';
import { createMockAssistantRepository } from './assistant/assistantRepository.http';

export { createMockAuthProvider } from './auth/providers/mockAuthProvider';

export const createMockRepositories = () => ({
  catalog: createMockCatalogRepository(),
  orders: createMockOrderRepository(),
  customer: createMockCustomerRepository(),
  engagement: createMockEngagementRepository(),
  shipping: createMockShippingRepository(),
  vault: createMockVaultRepository(),
  seo: createMockSeoRepository(),
  assistant: createMockAssistantRepository(),
});
