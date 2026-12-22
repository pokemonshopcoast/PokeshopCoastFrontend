'use client';
import { useEffect, useState } from 'react';
import { getServices } from '@/services/container';
import { emptyResultLinks } from '@/domain/catalog';
import ProductGrid from '@/components/product/ProductGrid';
import Pagination from './Pagination';

/**
 * Grilla + paginación de un listado guardado.
 *
 * `refresh`: las páginas 2 en adelante no se borran con cada cambio del catálogo (son
 * cientos), así que el navegador le pide la lista de hoy al backend y la reemplaza si
 * cambió. Si el backend falla, queda la guardada.
 */
export default function ListingResults({ listing, refresh = false, basePath, emptyMessage }) {
  const [current, setCurrent] = useState(listing);

  useEffect(() => {
    setCurrent(listing);
    if (!refresh) return undefined;
    let active = true;
    getServices().catalog.getProductPage(listing.filters).then((fresh) => active && setCurrent(fresh), () => {});
    return () => {
      active = false;
    };
  }, [listing, refresh]);

  const { outlet, ...paginationFilters } = current.filters;
  return (
    <>
      <ProductGrid products={current.items} emptyMessage={emptyMessage} emptyLinks={basePath === '/outlet' ? [] : emptyResultLinks(current.filters)} />
      <Pagination page={current.page} totalPages={current.totalPages} filters={basePath === '/outlet' ? paginationFilters : current.filters} basePath={basePath} />
    </>
  );
}
