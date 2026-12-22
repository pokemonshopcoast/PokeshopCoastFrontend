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

import { SHOP_REWRITES } from './src/config/shopRoutes.js';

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

// Una por build; los procesos hijos del build la heredan (ver services/http/pageData.js).
process.env.DATA_VERSION ??= String(Date.now());

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { DATA_VERSION: process.env.DATA_VERSION },

  // El build arma ~5.000 fichas pidiéndole cada una al backend, que es chico: 8 a la vez como
  // mucho. Una página que tarda más de staticPageGenerationTimeout se reintenta.
  experimental: { cpus: 2, staticGenerationMaxConcurrency: 4, staticGenerationRetryCount: 3 },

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
      ...staticHeaders,
    ];
  },

  // /tienda?… → páginas guardadas, sin función (config/shopRoutes.js).
  async rewrites() {
    return { beforeFiles: SHOP_REWRITES };
  },

  async redirects() {
    const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace('/api/v1', '');
    return [
      { source: '/admin', destination: `${backendUrl}/admin/`, permanent: false },
      // Nombres que piden solos los iPhone y algunos navegadores: daban 404.
      { source: '/:icon(apple-touch-icon-precomposed.png|apple-touch-icon-\\d+x\\d+.png|apple-touch-icon-\\d+x\\d+-precomposed.png)', destination: '/apple-touch-icon.png', permanent: true },
      { source: '/favicon.png', destination: '/favicon-96x96.png', permanent: true },
      // Modo presentación (ver src/config/presentation.js): todo vuelve a la home.
      // Acá y no en el middleware: una redirección fija no gasta función.
      ...(process.env.NEXT_PUBLIC_HOME_ONLY === 'true'
        ? [{ source: '/:path((?!_next/|api/|vista-previa$|acceso-desarrollo$|desuscribirse$|.*\\..*).+)', destination: '/', permanent: false }]
        : []),
    ];
  },
};

export default nextConfig;
