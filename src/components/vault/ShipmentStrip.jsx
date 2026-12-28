'use client';
import { useCartStore } from '@/store/cartStore';
import { useHydrated } from '@/hooks/useHydrated';
import { shipmentText } from '@/domain/vault';
import Link from '@/components/ui/Link';
import Button from '@/components/ui/Button';

/** En la tienda, mientras arma un envío con claims: qué lleva y cómo seguir. Sale del carrito, no consulta nada. */
export default function ShipmentStrip() {
  const hydrated = useHydrated();
  const vault = useCartStore((s) => s.vault);
  const items = useCartStore((s) => s.items);
  if (!hydrated || !vault.length) return null;
  return (
    <aside aria-label="Tu envío" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-coast-ink p-4 text-white md:px-6">
      <p className="min-w-0 flex-1 basis-[220px] text-[14px] leading-snug">
        <strong className="block font-heading text-[18px]">Estás sumando productos a tu envío</strong>
        {shipmentText(vault, items)}
      </p>
      <Link href="/cuenta/vault" className="text-[13px] font-semibold underline underline-offset-4">Volver a mi vault</Link>
      <Button href="/checkout" variant="accent" size="sm">Elegir envío</Button>
    </aside>
  );
}
