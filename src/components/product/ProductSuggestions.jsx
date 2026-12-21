'use client';
import { useEffect, useState } from 'react';
import ProductRail from '@/components/home/ProductRail';
import { getServices } from '@/services/container';
import CompleteYourOrder from './CompleteYourOrder';
import { ProductRailSkeleton } from './ProductSkeletons';

const RELATED_TITLE = 'Te puede interesar';
const FRESH_MS = 60_000;

// Las dos vidrieras de una ficha salen del mismo pedido.
let last = null;
function load(product) {
  if (last?.slug !== product.slug || Date.now() - last.at > FRESH_MS) {
    last = { slug: product.slug, at: Date.now(), promise: getServices().catalog.getSuggestions(product) };
  }
  return last.promise;
}

/**
 * Se piden desde el navegador y no al armar la página: menos CPU de Vercel y HTML
 * más liviano por ficha, y las sugerencias no quedan viejas en la copia de la CDN.
 */
function useSuggestions({ id, slug, category }) {
  const [state, setState] = useState(null); // { slug, related, complete }
  useEffect(() => {
    let active = true;
    // getSuggestions ya cae a la lista por categoría; si también falla, no se muestran.
    load({ id, slug, category }).then(
      (data) => active && setState({ slug, ...data }),
      () => active && setState({ slug, related: [], complete: [] }),
    );
    return () => {
      active = false;
    };
  }, [id, slug, category]);
  return state?.slug === slug ? state : null;
}

export function Complements(props) {
  const data = useSuggestions(props);
  return data ? <CompleteYourOrder products={data.complete} /> : null;
}

export function RelatedProducts(props) {
  const data = useSuggestions(props);
  return data ? <ProductRail title={RELATED_TITLE} products={data.related} limit={8} /> : <ProductRailSkeleton title={RELATED_TITLE} />;
}
