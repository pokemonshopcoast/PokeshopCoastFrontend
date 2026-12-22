import { Suspense } from 'react';
import { NOINDEX_FOLLOW } from '@/seo/indexing';
import FilteredShop from '@/components/shop/FilteredShop';
import TiendaLoading from '@/components/shop/ShopSkeleton';

/** Búsquedas y filtros: una sola página guardada para todas las combinaciones (config/shopRoutes.js). */
export const metadata = { title: 'Tienda de cartas Pokémon TCG', robots: NOINDEX_FOLLOW };

export default function FilteredShopPage() {
  return (
    <Suspense fallback={<TiendaLoading />}>
      <FilteredShop />
    </Suspense>
  );
}
