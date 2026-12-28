import { Suspense } from 'react';
import { CATEGORIES } from '@/domain/catalog';
import PageHeader from '@/components/ui/PageHeader';
import { ShopFiltersSkeleton } from '@/components/product/ProductSkeletons';
import ShipmentStrip from '@/components/vault/ShipmentStrip';
import ShopFilters from './ShopFilters';

export const shopTitle = ({ category, search } = {}) =>
  CATEGORIES.find((c) => c.slug === category)?.name || (search ? `“${search}”` : 'Todo el catálogo');

export const countLabel = (total) => `${total} ${total === 1 ? 'producto' : 'productos'}`;

/** Lo común de /tienda: encabezado, filtros y debajo los resultados. */
export default function ShopLayout({ title, count, children }) {
  return (
    <>
      <PageHeader eyebrow="Tienda" title={title}>{count}</PageHeader>
      <div className="container-site">
        <ShipmentStrip />
        <div className="mb-10">
          <Suspense fallback={<ShopFiltersSkeleton />}>
            <ShopFilters />
          </Suspense>
        </div>
        {children}
      </div>
    </>
  );
}
