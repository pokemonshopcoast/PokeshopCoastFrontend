import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { Truck, ShieldCheck, CreditCard } from 'lucide-react';
import { getServices } from '@/services/container';
import { listProductSlugs } from '@/seo/productSlugs';
import { FAILED, loadForPage } from '@/services/cache/pageLife';
import KeepLoading from '@/components/ui/KeepLoading';
import Link from '@/components/ui/Link';
import Sprite from '@/components/ui/Sprite';
import { ProductDetailSkeleton } from '@/components/product/ProductSkeletons';
import { defaultDescription, productView } from '@/domain/product';
import ProductGallery from '@/components/product/ProductGallery';
import DamageNote from '@/components/product/DamageNote';
import ProductBreadcrumb from '@/components/product/ProductBreadcrumb';
import { Complements, RelatedProducts } from '@/components/product/ProductSuggestions';
import { LiveDiscountBadge, LivePrices, LivePurchase, LiveStickyBuyBar, LiveStock } from '@/components/product/LiveProduct';
import { Description, DetailRows, ShippingInfo } from '@/components/product/ProductInfo';
import InfoSection from '@/components/product/InfoSection';
import LotCards from '@/components/product/LotCards';
import JsonLd from '@/components/seo/JsonLd';
import { openGraph } from '@/config/seo';
import { CertBadge, ConditionBadge, HolofoilTag, TraitBadges } from '@/components/product/ProductBadges';

/**
 * Guardada hasta que el backend avise que el producto cambió (config/cacheTags.js). Los 30
 * días (LIFE.product) son la red de seguridad por si un aviso se pierde.
 */
export const revalidate = 2592000;

/**
 * En producción quedan todas armadas en el build. En los previews y en local, unas pocas:
 * son ~5.000 pedidos al backend. Si la lista falla, cada ficha se arma en su primera visita.
 */
export async function generateStaticParams() {
  const all = await listProductSlugs(getServices().seo);
  return (process.env.VERCEL_ENV === 'production' ? all : all.slice(0, 20)).map((slug) => ({ slug }));
}

// generateMetadata y la página piden el mismo producto: una sola llamada a la API.
// Un slug que no existe da 404 y uno renombrado 308, de verdad: por eso no hay loading.js
// en esta ruta ni más arriba (con uno, Next contesta 200 y Google lo toma como página válida).
const loadProduct = cache(async (slug) => {
  const product = await loadForPage(`producto ${slug}`, () => getServices().catalog.getProduct(slug));
  if (product) return product;
  // Producto renombrado: el slug viejo (ya indexado o compartido) va con 308 al nuevo.
  const target = await getServices().seo.resolveRedirect(`/tienda/${slug}`);
  if (target) permanentRedirect(target);
  notFound();
});
// Recargo de Mercado Pago del backoffice. Se pide en paralelo con el producto
// (no suma espera) y si falla la página sale igual, con el precio solo.
// Solo lo que muestra PaymentPrices: esto queda guardado en el HTML de la ficha, y los datos
// para transferir y el envío gratis cambian sin que el backend avise (los usa el checkout, en vivo).
const loadPaymentConfig = async () => {
  const config = await loadForPage('recargo de Mercado Pago', () => getServices().orders.getPaymentConfig(), { shared: true });
  if (config === FAILED || !config) return null;
  const { card_surcharge_enabled, card_surcharge_percent, mercadopago_enabled, transfer_enabled } = config;
  return { card_surcharge_enabled, card_surcharge_percent, mercadopago_enabled, transfer_enabled };
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (product === FAILED) return { title: 'Producto' };
  const seo = product.seo || {};
  const description = seo.description || `${product.name} en PokeShop Coast. Envíos a todo el país.`;
  // Canonical con el slug real del producto, no el de la URL pedida.
  const canonical = `/tienda/${product.slug || slug}`;
  return {
    // El título del backend ya trae la marca: va sin la plantilla "| PokeShop Coast".
    title: seo.title ? { absolute: seo.title } : product.name,
    description,
    alternates: { canonical },
    openGraph: openGraph({
      url: canonical,
      title: seo.title || product.name,
      description,
      images: product.image_url ? [{ url: product.image_url, alt: product.name }] : [],
    }),
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const [product, paymentConfig] = await Promise.all([loadProduct(slug), loadPaymentConfig()]);
  if (product === FAILED) return <KeepLoading><ProductDetailSkeleton /></KeepLoading>;

  const view = productView(product);
  const isCard = view.kind === 'single' || view.kind === 'slab';
  // Solo lo necesario: lo que se le pasa a un componente del navegador viaja en el HTML.
  const suggestionsFor = { id: product.id, slug: product.slug, category: view.categorySlug };
  const artist = view.catalog?.artist;
  const details = [
    ['Set', view.catalog?.set_name],
    ['Número', view.catalog?.number],
    ['Rareza', view.catalog?.rarity],
    ['Artista', artist && (
      <Link key="artista" href={`/tienda?artist=${encodeURIComponent(artist.slug)}`} className="underline underline-offset-4 transition-colors hover:text-coast-red-dark">
        {artist.name}
      </Link>
    )],
    ['Acabado', view.finish],
    ['Idioma', view.language?.label],
    ['Certificación', view.certLabel],
    ['Estado', view.condition?.label],
    ['Categoría', view.category],
  ];

  return (
    <>
      <JsonLd data={product.seo?.json_ld} />

      <div className="container-site pt-5 md:pt-8">
        <ProductBreadcrumb category={view.category} categorySlug={view.categorySlug} name={view.name} />
      </div>

      <section className="container-site grid gap-8 pb-8 pt-5 md:pt-6 lg:grid-cols-2 lg:gap-16">
        <div className="group min-w-0">
          <ProductGallery images={view.images} alt={view.name} effect={view.isCard ? 'tilt' : 'zoom'}>
            <div className="absolute left-5 top-5 z-10 flex flex-col items-start gap-2">
              <LiveDiscountBadge product={product} />
            </div>
          </ProductGallery>
        </div>

        <div className="fade-up min-w-0 lg:pt-2" style={{ '--delay': '0.1s' }}>
          {view.subtitle && <p className="eyebrow mb-2">{view.subtitle}</p>}
          <h1 className="font-display text-[30px] font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-5xl">{view.title}</h1>
          {(view.isHolofoil || view.traitBadges.length > 0) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <HolofoilTag show={view.isHolofoil} />
              {view.traitBadges.length > 0 && <TraitBadges badges={view.traitBadges} withLabel />}
            </div>
          )}

          {view.language && view.languageSentence && (
            <p className="mt-4 flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.06em]">
              <Sprite name={view.language.flag} className="h-7 w-7 rounded-full shadow-sm ring-1 ring-black/10" style={{ backgroundPosition: view.language.focus }} />
              {view.languageSentence}
            </p>
          )}

          <LivePrices product={product} config={paymentConfig} />

          <div className="mt-5 flex flex-col items-start gap-3">
            {view.certLabel && <CertBadge label={view.certLabel} large />}
            <ConditionBadge condition={view.condition} detailed />
            <LiveStock product={product} />
            {view.isOutlet && <DamageNote note={view.damageNote} />}
          </div>

          <div id="buy-anchor" className="mt-6">
            <LivePurchase product={product} />
          </div>

          <ul className="mt-5 space-y-2.5 text-[13px] text-uns-muted">
            <li className="flex items-start gap-3"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-coast-red" /> {view.trustLine}</li>
            <li className="flex items-start gap-3"><Truck size={16} className="mt-0.5 shrink-0 text-coast-red" /> Envíos a todo el país o retiro en persona.</li>
            <li className="flex items-start gap-3"><CreditCard size={16} className="mt-0.5 shrink-0 text-coast-red" /> Mercado Pago en cuotas o transferencia.</li>
          </ul>

          <div className="mt-6">
            <Complements {...suggestionsFor} />
          </div>

          <div className="mt-6 border-b border-coast-line">
            <InfoSection title="Descripción">
              <Description
                text={view.description}
                fallback={defaultDescription(view.kind, { name: view.name, setName: view.catalog?.set_name })}
              />
            </InfoSection>
            <InfoSection title={isCard ? 'Detalles de la carta' : 'Detalles'}>
              <DetailRows rows={details} />
            </InfoSection>
            <InfoSection title="Envíos y pagos">
              <ShippingInfo />
            </InfoSection>
          </div>
        </div>
      </section>

      {view.lotCards.length > 0 && <LotCards cards={view.lotCards} />}

      <RelatedProducts {...suggestionsFor} />

      <LiveStickyBuyBar product={product} />
    </>
  );
}
