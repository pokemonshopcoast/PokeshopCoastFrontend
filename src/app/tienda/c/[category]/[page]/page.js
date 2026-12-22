import { notFound } from 'next/navigation';
import { ALL_PRODUCTS, CATEGORY_SLUGS } from '@/config/shopRoutes';
import ShopPage, { shopMetadata } from '@/components/shop/ShopPage';

/**
 * Categorías y paginación. El público las ve como /tienda?category=…&page=…
 * (config/shopRoutes.js). Duración: LIFE en config/cacheTags.js; la página 1 se renueva con
 * cada cambio del catálogo y las demás cada 7 días (el navegador las pone al día).
 */
export const revalidate = 604800;

/** Las portadas de categoría quedan armadas en el build; el resto, en su primera visita. */
export const generateStaticParams = () => CATEGORY_SLUGS.map((category) => ({ category, page: '1' }));

async function readParams(params) {
  const { category, page } = await params;
  if (!/^[1-9]\d{0,4}$/.test(page) || ![ALL_PRODUCTS, ...CATEGORY_SLUGS].includes(category)) notFound();
  return { category: category === ALL_PRODUCTS ? undefined : category, page: Number(page) };
}

export async function generateMetadata({ params }) {
  return shopMetadata(await readParams(params));
}

export default async function ShopListingPage({ params }) {
  return <ShopPage {...(await readParams(params))} />;
}
