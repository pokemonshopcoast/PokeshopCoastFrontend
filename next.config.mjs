import { join } from 'node:path';
import { SHOP_REWRITES } from './src/config/shopRoutes.js';

/**
 * Archivos de /public: sin esto el navegador los vuelve a pedir en cada
 * navegación (hubo celulares con miles de pedidos del favicon en un día).
 * Si se cambia uno, conviene cambiarle el nombre.
 */
const BROWSER_CACHE = 'public, max-age=604800, stale-while-revalidate=86400';
const staticHeaders = [
  '/:file(favicon.ico|favicon-96x96.png|apple-touch-icon.png|web-app-manifest-192x192.png|web-app-manifest-512x512.png|site.webmanifest)',
  '/:folder(brand|brands|hero|maintenance|payments|products)/:path*',
].map((source) => ({ source, headers: [{ key: 'Cache-Control', value: BROWSER_CACHE }] }));

// Una por build; los procesos hijos del build la heredan (ver services/http/pageData.js).
process.env.DATA_VERSION ??= String(Date.now());

/**
 * Por defecto Next parte el código en ~18 JS y 2 CSS por página, y Vercel cuenta cada archivo
 * como un pedido. Lo que comparten las páginas de la tienda va en un solo JS, y el CSS en uno.
 */
const SHOP_CHUNK = /^app\/(layout|error|not-found|page|tienda\/.+|outlet\/.+)$/;
function joinFiles(cacheGroups) {
  cacheGroups.shop = {
    name: 'tienda',
    chunks: (chunk) => SHOP_CHUNK.test(chunk.name || ''),
    test: (module) => !module.type?.startsWith('css'),
    minChunks: 2,
    priority: 35,
    enforce: true,
  };
  cacheGroups.styles = { name: 'estilos', type: 'css/mini-extract', chunks: 'all', priority: 50, enforce: true };
}

const VERCEL_HOST = 'pokeshop-coast-frontend\\.vercel\\.app';
const SITE_URL = 'https://www.pokeshopcoast.com.ar';

/** Datos de prueba: la tienda publicada no los usa, así que no van en su código. */
const MOCKS = 'src/services/mockRepositories.js';

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { DATA_VERSION: process.env.DATA_VERSION },

  // El build arma ~5.000 fichas pidiéndole cada una al backend, que es chico: 8 a la vez como
  // mucho. Una página que tarda más de staticPageGenerationTimeout se reintenta.
  experimental: { cpus: 2, staticGenerationMaxConcurrency: 4, staticGenerationRetryCount: 3 },

  // Sin el optimizador de Vercel (/_next/image): tiene cupo propio y cada tamaño es otro pedido.
  // Las fotos de producto salen del bucket, que ya las guarda en tres tamaños (domain/images.js).
  images: { unoptimized: true },

  webpack: (config, { dev, isServer, dir }) => {
    if (!dev && !isServer) joinFiles(config.optimization.splitChunks.cacheGroups);
    if (!dev && process.env.NEXT_PUBLIC_TMP_MOCKS !== '1') config.resolve.alias[join(dir, MOCKS)] = false;
    return config;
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
      // La dirección de Vercel es la misma tienda con otro nombre: cada visita guarda y gasta otra
      // copia. Solo esa dirección exacta: los previews tienen otra. /api/ sigue igual, porque el
      // aviso del backend (/api/revalidar) no sigue redirecciones.
      { source: '/:path((?!api/|_next/).*)', has: [{ type: 'host', value: VERCEL_HOST }], destination: `${SITE_URL}/:path`, permanent: true },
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
