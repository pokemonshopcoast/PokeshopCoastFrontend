/**
 * Composition root (Abstract Factory + Singleton).
 *
 * El ÚNICO lugar que arma las dependencias entre servicios. Páginas y
 * componentes piden servicios con getServices(); nunca importan un
 * repositorio directamente. El sitio siempre habla con el backend
 * (NEXT_PUBLIC_API_URL); los repositorios en memoria (src/mocks) quedan solo
 * para los tests, que los piden con createServices({ useMocks: true }).
 *
 * Auth: Supabase si está configurado; si no, mock (en modo mocks), login de
 * desarrollo contra el backend (NEXT_PUBLIC_DEV_LOGIN) o apagado.
 */
import { env, isSupabaseConfigured } from '@/config/env';
import { createHttpClient } from './http/httpClient';
import { createHttpCatalogRepository } from './catalog/catalogRepository.http';
import { createMockCatalogRepository } from './catalog/catalogRepository.mock';
import { createCatalogService } from './catalog/catalogService';
import { createHttpOrderRepository } from './orders/orderRepository.http';
import { createMockOrderRepository } from './orders/orderRepository.mock';
import { createOrderService } from './orders/orderService';
import { createHttpCustomerRepository } from './customer/customerRepository.http';
import { createMockCustomerRepository } from './customer/customerRepository.mock';
import { createHttpEngagementRepository, createMockEngagementRepository } from './engagement/engagementRepository.http';
import { createEngagementService } from './engagement/engagementService';
import { createSupabaseAuthProvider } from './auth/providers/supabaseAuthProvider';
import { createMockAuthProvider } from './auth/providers/mockAuthProvider';
import { createDisabledAuthProvider } from './auth/providers/disabledAuthProvider';
import { createDevApiAuthProvider } from './auth/providers/devApiAuthProvider';
import { createAuthService } from './auth/authService';
import { createHttpShippingRepository } from './shipping/shippingRepository.http';
import { createMockShippingRepository } from './shipping/shippingRepository.mock';
import { createHttpVaultRepository } from './vault/vaultRepository.http';
import { createMockVaultRepository } from './vault/vaultRepository.mock';
import { createPasswordRecoveryService } from './auth/passwordRecoveryService';
import { createHttpSeoRepository, createMockSeoRepository } from './seo/seoRepository.http';
import { createHttpAssistantRepository, createMockAssistantRepository } from './assistant/assistantRepository.http';

function pickAuthProvider({ useMocks, supabase, devLogin, apiUrl }) {
  if (supabase) return createSupabaseAuthProvider(supabase);
  if (useMocks) return createMockAuthProvider();
  if (devLogin) return createDevApiAuthProvider(createHttpClient({ baseUrl: apiUrl }));
  return createDisabledAuthProvider();
}

/**
 * @param {object} [options] todo inyectable para tests
 */
export function createServices({
  useMocks = process.env.NEXT_PUBLIC_TMP_MOCKS === '1',
  apiUrl = env.apiUrl,
  supabase = isSupabaseConfigured ? { url: env.supabaseUrl, key: env.supabaseKey } : null,
  devLogin = env.devLogin,
  authProvider = pickAuthProvider({ useMocks, supabase, devLogin, apiUrl }),
} = {}) {
  const auth = createAuthService(authProvider);
  const passwordRecovery = createPasswordRecoveryService(authProvider);
  const getCustomerToken = () => auth.getAccessToken();

  const http = createHttpClient({ baseUrl: apiUrl });
  const repos = useMocks
    ? {
        catalog: createMockCatalogRepository(),
        orders: createMockOrderRepository(),
        customer: createMockCustomerRepository(),
        engagement: createMockEngagementRepository(),
        shipping: createMockShippingRepository(),
        vault: createMockVaultRepository(),
        seo: createMockSeoRepository(),
        assistant: createMockAssistantRepository(),
      }
    : {
        catalog: createHttpCatalogRepository(http),
        orders: createHttpOrderRepository(http, { getCustomerToken }),
        customer: createHttpCustomerRepository(http, { getCustomerToken }),
        engagement: createHttpEngagementRepository(http),
        shipping: createHttpShippingRepository(http, { getCustomerToken }),
        vault: createHttpVaultRepository(http, { getCustomerToken }),
        seo: createHttpSeoRepository(http),
        assistant: createHttpAssistantRepository(http, { getCustomerToken }),
      };

  return Object.freeze({
    mode: useMocks ? 'mock' : 'http',
    auth,
    passwordRecovery,
    catalog: createCatalogService(repos.catalog),
    orders: createOrderService(repos.orders),
    customer: repos.customer,
    engagement: createEngagementService(repos.engagement),
    shipping: repos.shipping,
    vault: repos.vault,
    seo: repos.seo,
    assistant: repos.assistant,
  });
}

let instance = null;

export function getServices() {
  instance ||= createServices();
  return instance;
}

/** Solo tests. */
export function setServicesForTesting(services) {
  instance = services;
}
