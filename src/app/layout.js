import localFont from 'next/font/local';
import './sprites.css';
import './globals.css';
import './assistant.css';
import { SITE, TOP_BANNER_MESSAGE, copyrightYear } from '@/config/site';
import { GOOGLE_SITE_VERIFICATION, SHARE_IMAGE, openGraph } from '@/config/seo';
import JsonLd from '@/components/seo/JsonLd';
import { organizationJsonLd, websiteJsonLd } from '@/seo/structuredData';
import { getServices } from '@/services/container';
import { loadHeaderData } from '@/services/site/headerData';
import { menuImages } from '@/components/header/menuData';
import Providers from '@/components/layout/Providers';
import SiteHeader from '@/components/header/SiteHeader';
import Footer from '@/components/layout/Footer';
import BotLauncher from '@/components/assistant/BotLauncher';
import FloatingContact from '@/components/layout/FloatingContact';
import CookieBanner from '@/components/layout/CookieBanner';
import GoogleTag from '@/components/layout/GoogleTag';
import PromoBanner from '@/components/layout/PromoBanner';
import SocialRail from '@/components/layout/SocialRail';
import CartDrawer from '@/components/cart/CartDrawer';
import { PRESENTATION_MODE } from '@/config/presentation';
import PresentationGuard from '@/components/layout/PresentationGuard';
import NavigationProgress from '@/components/layout/NavigationProgress';
import SiteGate from '@/components/layout/SiteGate';
import LaunchPage from '@/components/launch/LaunchPage';
import { launchLabels } from '@/config/launch';
import { getMaintenanceState } from '@/services/site/siteStatus';
import { headers } from 'next/headers';
import { preconnect } from 'react-dom';
import { isAlwaysOpen } from '@/config/alwaysOpen';

// Mismas familias que unsobremas.com (Wappalyzer → Google Font API).
// Archivos propios (src/app/fonts): con next/font/google cada build los bajaba de
// Google, y cuando Google cambió el formato de una URL el deploy falló.
// Roboto y Roboto Condensed salen del MISMO archivo variable (un pedido en vez de cuatro):
// cada peso va declarado aparte para que se vea igual que con los archivos sueltos.
const roboto = localFont({
  src: [
    { path: './fonts/roboto-variable.woff2', weight: '400', style: 'normal' },
    { path: './fonts/roboto-variable.woff2', weight: '500', style: 'normal' },
    { path: './fonts/roboto-variable.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-roboto',
  display: 'swap',
});
const robotoCondensed = localFont({
  src: [
    { path: './fonts/roboto-variable.woff2', weight: '700', style: 'normal' },
    { path: './fonts/roboto-condensed-700-italic.woff2', weight: '700', style: 'italic' },
  ],
  declarations: [{ prop: 'font-stretch', value: '75%' }],
  variable: '--font-roboto-condensed',
  display: 'swap',
});
const barlowCondensed = localFont({
  src: [{ path: './fonts/barlow-condensed-700.woff2', weight: '700', style: 'normal' }],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

export const viewport = {
  themeColor: '#FCFCFC',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
};

const BASE_METADATA = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — Cartas Pokémon TCG en Argentina`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  // Paquete de RealFaviconGenerator en /public. Sin favicon.svg a propósito:
  // el que venía pesaba 1,6 MB (un PNG embebido) y los navegadores lo preferirían.
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
    ],
    shortcut: '/favicon.ico',
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
  },
  manifest: '/site.webmanifest',
  appleWebApp: { title: SITE.name },
  // Imagen al compartir y la miniatura que Google puede tomar: el logo actual (no el de Tiendanube).
  openGraph: openGraph({ url: '/', title: `${SITE.name} — Cartas Pokémon TCG en Argentina`, description: SITE.description, images: [SHARE_IMAGE] }),
  twitter: { card: 'summary', images: [SHARE_IMAGE.url] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  // Search Console (también está el archivo public/googlec4d88a0b592d5be2.html).
  verification: { google: GOOGLE_SITE_VERIFICATION },
  formatDetection: { telephone: false },
};

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

// Antes de la apertura Google no indexa. En mantenimiento sí: la página guardada trae la
// tienda (el cartel lo pone SiteGate encima), y un noindex guardado podría sobrevivir a la
// reapertura y sacar la tienda de Google.
export async function generateMetadata() {
  const { beforeLaunch } = await getMaintenanceState();
  if (beforeLaunch) {
    // La home SÍ se indexa antes de la apertura: con noindex Google borraba la
    // marca del buscador y seguía mostrando la ficha vieja de Tiendanube (logo
    // viejo, sin favicon). Título y descripción son los de la tienda, no los
    // de la cuenta regresiva, para que el resultado quede bien el día 1.
    if ((await headers()).get('x-pk-path') === '/') return BASE_METADATA;
    return {
      ...BASE_METADATA,
      robots: { index: false, follow: false },
      title: `${SITE.name} — Abrimos el ${launchLabels().day}`,
      description: 'Singles, slabs certificados y producto sellado de Pokémon TCG. Gran apertura de la tienda online.',
    };
  }
  return BASE_METADATA;
}

export default async function RootLayout({ children }) {
  const fonts = `${roboto.variable} ${robotoCondensed.variable} ${barlowCondensed.variable}`;

  // OJO: este layout queda guardado en TODAS las páginas (config/cacheTags.js). Leer acá
  // cookies, headers o un fetch sin cache las vuelve dinámicas: una función por visita.
  const { status, maintenance, launch, preview, beforeLaunch } = await getMaintenanceState();
  // Links de los mails (baja de newsletter): se ven igual, en una página simple sin la tienda.
  // headers() vuelve dinámico al sitio solo mientras no abrió: así la apertura es a la hora justa.
  if (launch && isAlwaysOpen((await headers()).get('x-pk-path'))) {
    return (
      <html lang="es" className={fonts}>
        <body>
          <header className="container-site flex justify-center border-b border-coast-line py-6">
            <span className="font-display text-2xl font-extrabold uppercase tracking-[-0.02em]">PokeShop Coast</span>
          </header>
          <main>{children}</main>
        </body>
      </html>
    );
  }
  // Antes de la apertura (config/launch.js): cuenta regresiva en cualquier URL.
  if (launch) {
    return (
      <html lang="es" className={fonts}>
        <body>
          <JsonLd data={organizationJsonLd()} />
          <JsonLd data={websiteJsonLd()} />
          <LaunchPage serverNow={Date.now()} />
        </body>
      </html>
    );
  }

  // Las imágenes del megamenú salen de la tienda (ver config/navigation.js). Nunca rompe:
  // si una búsqueda falla, ese bloque queda sin foto.
  // Los filtros, el carrito y la cuenta le hablan a la API desde el navegador:
  // la conexión (DNS + TLS) queda abierta antes del primer pedido.
  const apiOrigin = originOf(process.env.NEXT_PUBLIC_API_URL);
  if (apiOrigin) preconnect(apiOrigin, { crossOrigin: 'anonymous' });

  const menu = await loadHeaderData(getServices().catalog);

  return (
    <html lang="es" className={fonts}>
      <body>
        <Providers>
          <NavigationProgress />
          {/* Sitio apagado desde el admin: tapa todo con la página de mantenimiento. */}
          {!preview && <SiteGate initial={maintenance ? { maintenance_title: status.maintenanceTitle, maintenance_message: status.maintenanceMessage } : null} />}
          {preview && (
            <div className="bg-coast-red py-2 text-center text-[11px] font-bold uppercase tracking-[0.1em] text-white">
              Vista previa ·{' '}
              {beforeLaunch
                ? `el público ve la cuenta regresiva hasta el ${launchLabels().day}`
                : 'el sitio está en mantenimiento para el público'}{' '}
              · <a href="/vista-previa?salir=1" className="underline underline-offset-2">Salir</a>
            </div>
          )}
          {status.showTopBanner && (
            <div className="bg-black py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.1em] text-white">
              {status.topBannerMessage || TOP_BANNER_MESSAGE}
            </div>
          )}
          <SiteHeader images={menuImages(menu)} />
          <main className="min-h-[60vh]">{children}</main>
          <Footer year={copyrightYear()} />
          <CartDrawer />
          {PRESENTATION_MODE && <PresentationGuard />}
          <SocialRail />
          <BotLauncher />
          <FloatingContact />
          <CookieBanner />
          <GoogleTag />
          {!PRESENTATION_MODE && <PromoBanner banner={status.promoBanner} />}
        </Providers>
      </body>
    </html>
  );
}
