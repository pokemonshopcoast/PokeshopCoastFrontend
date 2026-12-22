import ShopPage, { shopMetadata } from '@/components/shop/ShopPage';

// Guardada (config/cacheTags.js). Las URLs con parámetros van a tienda/c (config/shopRoutes.js).
export const revalidate = 86400;

export const metadata = shopMetadata();

export default function TiendaPage() {
  return <ShopPage />;
}
