import { cache } from 'react';
import { draftMode } from 'next/headers';
import { LIFE, TAG_ALL } from '@/config/cacheTags';
import { FAILED, loadForPage } from '@/services/cache/pageLife';
import { pageData } from '@/services/http/pageData';
import { env } from '@/config/env';
import { isBeforeLaunch } from '@/config/launch';
import { internalHeaders } from '@/services/http/internalHeaders';

/**
 * Estado del sitio (mantenimiento y barra superior)
 * =================================================
 * Lo decide el admin: Configuración de la tienda → Sitio → "Sitio activo".
 * El backend lo publica en GET /site-config/.
 *
 * Falla abierto, igual que Crack: si el backend no responde en 3 s o devuelve
 * cualquier cosa rara, el sitio queda ABIERTO. Una caída del backend nunca
 * tiene que cerrarle la tienda a la gente.
 *
 * `cache` de React: el layout y su generateMetadata comparten una sola
 * consulta por página.
 *
 * Lo que sale de acá queda guardado en las páginas (config/cacheTags.js) hasta que
 * cambie la configuración. «Sitio activo» además se mira en vivo: ver SiteGate.
 */

const TIMEOUT_MS = 3000;
// launchOpen false: sin backend, la apertura la decide la fecha (config/launch.js), que abre sola igual.
const OPEN = Object.freeze({ isActive: true, launchOpen: false, maintenanceTitle: '', maintenanceMessage: '', showTopBanner: true, topBannerMessage: '', promoBanner: null, homeHero: null });

export const getSiteStatus = cache(async () => {
  // Si no responde, la página sale sin banner ni foto del admin y dura un minuto, no un mes.
  const status = await loadForPage('configuración del sitio', fetchSiteStatus, { shared: true });
  return status === FAILED ? OPEN : status;
});

async function fetchSiteStatus() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const { headers, ...options } = pageData(LIFE.product, TAG_ALL);
  try {
    const response = await fetch(`${env.apiUrl}/site-config/`, { ...options, signal: controller.signal, headers: { ...headers, ...internalHeaders() } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return {
      isActive: data.is_active !== false,
      // Plan B del lanzamiento: «Inaugurar ya» en el admin abre la tienda aunque no sea la fecha.
      launchOpen: data.launch_open === true,
      maintenanceTitle: data.maintenance_title || '',
      maintenanceMessage: data.maintenance_message || '',
      showTopBanner: data.show_top_banner !== false,
      topBannerMessage: data.top_banner_message || '',
      // Banner de promo (admin → Configuración → Banner); null = no se muestra.
      promoBanner: data.promo_banner?.image ? data.promo_banner : null,
      // Foto del banner principal (admin → Configuración → Imágenes); null = la de config/home.js.
      homeHero: data.home_hero?.image ? data.home_hero : null,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Acceso de desarrollo desde la página de mantenimiento ("Acceso desarrollo").
 * Un solo usuario. La contraseña no está en el código: solo su huella SHA-256.
 */
const DEV_ACCESS = Object.freeze({
  username: 'martin',
  passwordHash: 'd08126b919180c6f1c13b17b27f20b90d02fae0042c87007e63583c1866603b1',
});

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function checkDevCredentials(username, password) {
  if (String(username || '').trim().toLowerCase() !== DEV_ACCESS.username) return false;
  return (await sha256Hex(`psc-dev:${password || ''}`)) === DEV_ACCESS.passwordHash;
}

/**
 * ¿Este navegador puede ver el sitio aunque esté en mantenimiento?
 * Es el modo borrador de Next: con su cookie, Vercel arma la página en cada visita en vez
 * de usar la guardada, y nunca la guarda para el público. Lo prenden:
 *   - el login de desarrollo de la página de mantenimiento
 *   - /vista-previa?token=<MAINTENANCE_PREVIEW_TOKEN> (si la variable existe)
 * Dura hasta cerrar el navegador o hasta el próximo deploy.
 */
const hasPreviewAccess = async () => (await draftMode()).isEnabled;

/**
 * Qué pantalla corresponde, sin tocar cookies ni red (se testea aparte).
 * Hasta la apertura, la de lanzamiento reemplaza a todo (también al
 * mantenimiento del admin). Después, todo como siempre: el admin apaga el
 * sitio y se ve la página de mantenimiento. La vista previa (acceso
 * desarrollo) pasa por las dos.
 */
export function resolveGate({ isActive, beforeLaunch, preview }) {
  if (preview) return { maintenance: false, launch: false };
  if (beforeLaunch) return { maintenance: false, launch: true };
  return { maintenance: !isActive, launch: false };
}

/**
 * Lo que el layout necesita saber: mantenimiento, lanzamiento o la tienda.
 * `gated`: el público no ve la tienda todavía (para la barra de vista previa y el noindex).
 */
export const getMaintenanceState = cache(async () => {
  const status = await getSiteStatus();
  const beforeLaunch = !status.launchOpen && isBeforeLaunch();
  const gated = !status.isActive || beforeLaunch;
  const preview = gated ? await hasPreviewAccess() : false;
  return { status, gated, preview, beforeLaunch, ...resolveGate({ isActive: status.isActive, beforeLaunch, preview }) };
});
