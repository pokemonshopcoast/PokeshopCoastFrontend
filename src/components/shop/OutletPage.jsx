import { FAILED } from '@/services/cache/pageLife';
import { SkeletonText } from '@/components/ui/Skeleton';
import KeepLoading from '@/components/ui/KeepLoading';
import { ProductGridSkeleton } from '@/components/product/ProductSkeletons';
import { countLabel } from './ShopLayout';
import { loadListing } from './ShopPage';
import ListingResults from './ListingResults';

export const outletMetadata = {
  title: 'Outlet',
  description: 'Cartas y sellados con detalles a precio de outlet. Cada producto tiene descripto su daño.',
  alternates: { canonical: '/outlet' },
};

/** Outlet: productos dañados o con detalles, siempre con el daño descripto. */
export default async function OutletPage({ page = 1 }) {
  const listing = await loadListing(undefined, page, true);
  const failed = listing === FAILED;
  return (
    <>
      <header className="container-site pb-8 pt-10 md:pb-10 md:pt-14">
        <p className="eyebrow mb-3">Precios especiales</p>
        <h1 className="font-heading text-[40px] font-bold leading-none text-coast-red-dark md:text-[64px]">Outlet</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-uns-muted">
          Cartas y sellados con detalles: dobleces, rayones, cajas golpeadas. Cada producto tiene el daño descripto en su
          ficha y la foto es la de la pieza que recibís.
        </p>
        <p className="mt-6 text-[12px] font-bold uppercase tracking-[0.1em] text-black">
          {failed ? <SkeletonText width="96px" /> : countLabel(listing.total)}
        </p>
      </header>
      <div className="container-site">
        {failed ? (
          <KeepLoading><ProductGridSkeleton /></KeepLoading>
        ) : (
          <ListingResults listing={listing} refresh={page > 1} basePath="/outlet" emptyMessage="Por ahora no hay productos en el outlet." />
        )}
      </div>
    </>
  );
}
