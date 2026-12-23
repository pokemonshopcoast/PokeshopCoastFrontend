'use client';
import { Trash2 } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import Thumb from '@/components/ui/Thumb';

/** Las cartas del vault que viajan en este envío, dentro de la lista del carrito. */
export default function VaultLines() {
  const vault = useCartStore((s) => s.vault);
  const toggle = useCartStore((s) => s.toggleVault);
  return vault.map((card) => (
    <li key={`vault-${card.id}`} className="flex gap-4 py-4">
      <Thumb src={card.image_url} className="h-24 w-20 shrink-0 object-contain" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-[13px] font-semibold">{card.name}</p>
          <button type="button" onClick={() => toggle(card)} aria-label={`No mandar ${card.name}`} className="text-coast-mist hover:text-coast-red">
            <Trash2 size={15} />
          </button>
        </div>
        <p className="mt-0.5 text-[12px] text-uns-muted">De tu vault</p>
        <p className="mt-auto pt-2 text-right text-[13px] font-bold text-emerald-700">Ya pagada</p>
      </div>
    </li>
  ));
}
