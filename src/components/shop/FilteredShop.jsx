'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getServices } from '@/services/container';
import { normalizeFilters } from '@/domain/catalog';
import { SkeletonText } from '@/components/ui/Skeleton';
import KeepLoading from '@/components/ui/KeepLoading';
import { ProductGridSkeleton } from '@/components/product/ProductSkeletons';
import ShopLayout, { countLabel, shopTitle } from './ShopLayout';
import ListingResults from './ListingResults';

/**
 * /tienda con búsqueda o filtros. La página es una sola para todas las combinaciones y
 * sale de la CDN; los resultados los pide el navegador directo al backend.
 */
export default function FilteredShop() {
  const query = useSearchParams().toString();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null); // { query, listing } | { query, failed }

  useEffect(() => {
    let active = true;
    const filters = normalizeFilters(Object.fromEntries(new URLSearchParams(query)));
    getServices().catalog.getProductPage(filters).then(
      (listing) => active && setResult({ query, listing }),
      () => active && setResult({ query, failed: true }),
    );
    return () => {
      active = false;
    };
  }, [query, attempt]);

  const current = result?.query === query ? result : null;
  const listing = current?.listing;
  const skeleton = <ProductGridSkeleton />;
  return (
    <ShopLayout
      title={shopTitle(Object.fromEntries(new URLSearchParams(query)))}
      count={listing ? countLabel(listing.total) : <SkeletonText width="96px" />}
    >
      {listing && <ListingResults listing={listing} basePath="/tienda" />}
      {!listing && (current?.failed ? <KeepLoading retry={() => setAttempt((n) => n + 1)}>{skeleton}</KeepLoading> : skeleton)}
    </ShopLayout>
  );
}
