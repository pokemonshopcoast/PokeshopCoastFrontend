'use client';
import { Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { getServices } from '@/services/container';
import { useAsync } from '@/hooks/useAsync';
import { useCartStore } from '@/store/cartStore';
import { formatPrice, toNumber } from '@/domain/money';
import { productView } from '@/domain/product';
import Link from '@/components/ui/Link';
import Thumb from '@/components/ui/Thumb';

function Item({ product }) {
  const quantity = useCartStore((s) => s.items.find((item) => item.id === product.id)?.quantity || 0);
  const add = useCartStore((s) => s.add);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const more = () => add(product, 1) || toast.error('No hay más unidades disponibles');
  return (
    <li className={`ship-item ${quantity ? 'is-in' : ''}`}>
      <Link href={`/tienda/${product.slug}`} className="block">
        <Thumb src={product.image_url_thumb || product.image_url} className="h-20 w-full bg-uns-stage object-contain p-2" />
        <span className="mt-2 line-clamp-2 min-h-[34px] text-[13px] font-semibold leading-snug" title={product.name}>{productView(product).title}</span>
      </Link>
      <div className="mt-2 flex items-center justify-between gap-1">
        <span className="text-[14px] font-bold tabular-nums">{formatPrice(toNumber(product.final_price, toNumber(product.price_ars)))}</span>
        <span className="flex items-center">
          {quantity > 0 && (
            <>
              <button type="button" className="ship-item__button" onClick={() => setQuantity(product.id, quantity - 1)} aria-label={`Quitar ${product.name}`}><Minus size={15} /></button>
              <span className="w-6 text-center text-[14px] font-bold tabular-nums">{quantity}</span>
            </>
          )}
          <button type="button" className="ship-item__button" onClick={more} aria-label={`Sumar ${product.name} al envío`}><Plus size={15} /></button>
        </span>
      </div>
    </li>
  );
}

/** Productos para mandar junto con las claims elegidas, sin salir del vault. Si no cargan, no aparece. */
export default function ShipmentProducts() {
  const { data } = useAsync(() => getServices().catalog.getNewArrivals(), []);
  const products = (data || []).filter((product) => product.in_stock !== false).slice(0, 12);
  if (!products.length) return null;
  return (
    <section aria-labelledby="vault-add" className="mt-6">
      <div className="vault-head">
        <h3 id="vault-add" className="font-heading text-[20px] font-bold leading-tight">Sumá productos a este envío</h3>
        <Link href="/tienda" className="text-[13px] font-semibold underline underline-offset-4">Ver toda la tienda</Link>
        <p>Va todo en el mismo paquete, con un solo envío.</p>
      </div>
      <ul className="ship-track">{products.map((product) => <Item key={product.id} product={product} />)}</ul>
    </section>
  );
}
