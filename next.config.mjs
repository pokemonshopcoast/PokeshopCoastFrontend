/**
 * Hosts de donde salen las imágenes de producto: el backend (en local sirve
 * /media/ desde disco) y el dominio público del bucket de R2 en producción
 * (NEXT_PUBLIC_MEDIA_URL, ej: https://media.pokeshopcoast.com).
 */
function imageHost(url, pathname) {
  try {
    const { protocol, hostname, port } = new URL(url);
    return { protocol: protocol.replace(':', ''), hostname, port, pathname };
  } catch {
    return null;
  }
}

const backendOrigin = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace(/\/api\/v1\/?$/, '');
const mediaHosts = [imageHost(backendOrigin, '/media/**'), imageHost(process.env.NEXT_PUBLIC_MEDIA_URL, '/**')].filter(Boolean);

import { TAG_ALL, TAG_CATALOG, productTag } from './src/config/cacheTags.js';
import { INFO_PATHS, LISTING_PATHS } from './src/config/cdnPaths.js';

/**
 * Cache de las páginas públicas en la CDN de Vercel (los navegadores no la ven).
 *
 * Sin esto cada visita arma la página de cero en una función. Son iguales para
 * todos: el carrito, la sesión y las facetas se piden desde el navegador. Precio y
 * stock (useLiveProduct) y el mantenimiento (SiteGate) se corrigen en vivo.
 *
 * `fresh`: segundos sin gastar una función. `stale`: después de eso, se sirve la
 * guardada una vez más mientras se arma la nueva. Un producto nuevo, una foto
 * o un banner pueden tardar fresh + stale en verse; un deploy o un
 * aviso del backend (POST /api/revalidar) lo limpian en el momento.
 * Cuenta, carrito, checkout y links de mails NO van acá: nunca se cachean.
 */
// Con el aviso del backend los cambios se ven en segundos; estos tiempos son solo
// la red de seguridad por si un aviso se pierde. Las fichas duran más porque son
// miles y cada una se visita poco: con menos tiempo casi nunca se reutilizan.
const HOUR = 3600;
const LISTING = { fresh: HOUR - 300, stale: 300, tag: TAG_CATALOG };
const CDN_CACHE = [
  ...LISTING_PATHS.map((source) => ({ source, ...LISTING })),
  { source: '/tienda/:slug', fresh: 24 * HOUR, stale: 300, tag: productTag(':slug') },
  ...INFO_PATHS.map((source) => ({ source, fresh: HOUR, stale: 300 })),
];

const cdnCacheHeaders = CDN_CACHE.map(({ source, fresh, stale, tag }) => ({
  source,
  // Vista previa del dueño (cookie de siteStatus.js): su versión nunca se guarda para el público.
  missing: [{ type: 'cookie', key: 'psc_preview' }],
  headers: [
    { key: 'Vercel-CDN-Cache-Control', value: `s-maxage=${fresh}, stale-while-revalidate=${stale}` },
    { key: 'Vercel-Cache-Tag', value: [TAG_ALL, tag].filter(Boolean).join(',') },
  ],
}));

/**
 * Archivos de /public: sin esto el navegador los vuelve a pedir en cada
 * navegación (hubo celulares con miles de pedidos del favicon en un día).
 * Si se cambia uno, conviene cambiarle el nombre.
 */
const BROWSER_CACHE = 'public, max-age=604800, stale-while-revalidate=86400';
const staticHeaders = [
  '/:file(favicon.ico|favicon-96x96.png|apple-touch-icon.png|web-app-manifest-192x192.png|web-app-manifest-512x512.png|site.webmanifest)',
  '/:folder(bot|brand|brands|flags|hero|insignias|maintenance|payments|products)/:path*',
].map((source) => ({ source, headers: [{ key: 'Cache-Control', value: BROWSER_CACHE }] }));

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Lista blanca explícita (mismo criterio que Crack): con `hostname: '**'`
    // /_next/image queda como proxy abierto y cualquiera quema la cuota.
    remotePatterns: [
      // Catálogo y fotos de producto: backend (local) y bucket público de R2.
      ...mediaHosts,
      // Imágenes de producto subidas desde el admin (mismo servicio de carga que Crack/Delta).
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      // Imágenes de los mocks de cartas. Se puede borrar cuando se conecte el backend.
      { protocol: 'https', hostname: 'images.pokemontcg.io' },
    ],
    formats: ['image/webp'],
    minimumCacheTTL: 31536000,
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      ...cdnCacheHeaders,
      ...staticHeaders,
    ];
  },

  async redirects() {
    const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace('/api/v1', '');
    return [
      { source: '/admin', destination: `${backendUrl}/admin/`, permanent: false },
      // Modo presentación (ver src/config/presentation.js): todo vuelve a la home.
      // Acá y no en el middleware: una redirección fija no gasta función.
      ...(process.env.NEXT_PUBLIC_HOME_ONLY === 'true'
        ? [{ source: '/:path((?!_next/|api/|vista-previa$|acceso-desarrollo$|desuscribirse$|.*\\..*).+)', destination: '/', permanent: false }]
        : []),
    ];
  },
};

export default nextConfig;
