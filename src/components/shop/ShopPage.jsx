import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getServices } from '@/services/container';
import { CATEGORIES } from '@/domain/catalog';
import { productForCard } from '@/domain/product';
import { openGraph } from '@/config/seo';
import { SITE } from '@/config/site';
import { shopIndexing } from '@/seo/indexing';
import { FAILED, loadForPage } from '@/services/cache/pageLife';
import { SkeletonText } from '@/components/ui/Skeleton';
import KeepLoading from '@/components/ui/KeepLoading';
import { ProductGridSkeleton } from '@/components/product/ProductSkeletons';
import ShopLayout, { countLabel, shopTitle } from './ShopLayout';
import ListingResults from './ListingResults';

/** Listado para una página guardada: 404 si esa página no existe (la última quedó vacía). */
export const loadListing = cache(async (category, page, outlet) => {
  const filters = { ...(category && { category }), ...(outlet && { outlet: 'true' }), page };
  const listing = await loadForPage('listado', () =>
    getServices().catalog.getProductPage(filters).catch((error) => {
      if (error?.status === 404) return null;
      throw error;
    })
  );
  if (!listing) notFound();
  return listing === FAILED ? listing : { ...listing, items: listing.items.map(productForCard) };
});

export function shopMetadata({ category: slug, page = 1 } = {}) {
  const category = CATEGORIES.find((c) => c.slug === slug);
  const { canonical } = shopIndexing({ category: slug, page });
  const pageSuffix = page > 1 ? ` — Página ${page}` : '';
  const title = `${category ? `${category.name} Pokémon TCG` : 'Tienda de cartas Pokémon TCG'}${pageSuffix}`;
  const description = category
    ? `${category.name} de Pokémon TCG en Argentina: ${category.blurb.toLowerCase()}. Envíos a todo el país y pago con Mercado Pago.`
    : SITE.description;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: openGraph({ url: canonical, title: `${title} | ${SITE.name}`, description }),
  };
}

/** /tienda, sus categorías y su paginación. No lee la URL: por eso se puede guardar. */
export default async function ShopPage({ category, page = 1 }) {
  const listing = await loadListing(category, page, false);
  const failed = listing === FAILED;
  return (
    <ShopLayout title={shopTitle({ category })} count={failed ? <SkeletonText width="96px" /> : countLabel(listing.total)}>
      {failed ? (
        <KeepLoading><ProductGridSkeleton /></KeepLoading>
      ) : (
        <ListingResults listing={listing} refresh={page > 1} basePath="/tienda" />
      )}
    </ShopLayout>
  );
}
