'use client';
import KeepLoading from '@/components/ui/KeepLoading';
import TiendaLoading from '@/components/shop/ShopSkeleton';

/** Si la tienda falla, queda su esqueleto y se reintenta sola. */
export default function TiendaError({ reset }) {
  return (
    <KeepLoading reset={reset}>
      <TiendaLoading />
    </KeepLoading>
  );
}
