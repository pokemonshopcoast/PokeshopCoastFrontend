'use client';
import { Trash2 } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { countCards, groupByClaim, shortDate } from '@/domain/vault';
import Thumb from '@/components/ui/Thumb';

/** Las claims que viajan en este envío, dentro de la lista del carrito: un renglón por claim. */
export default function VaultLines() {
  const vault = useCartStore((s) => s.vault);
  const toggleClaim = useCartStore((s) => s.toggleClaim);
  return groupByClaim(vault).map(({ date, cards }) => (
    <li key={`claim-${date}`} className="flex gap-4 py-4">
      <Thumb src={cards[0].image_url} className="h-24 w-20 shrink-0 object-contain" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[13px] font-semibold">Claim del {shortDate(date)}</p>
          <button type="button" onClick={() => toggleClaim(cards)} aria-label={`Quitar la claim del ${shortDate(date)}`} className="text-coast-mist hover:text-coast-red">
            <Trash2 size={15} />
          </button>
        </div>
        <p className="mt-0.5 line-clamp-2 text-[12px] text-uns-muted">{countCards(cards.length)}: {cards.map((card) => card.name).join(', ')}</p>
        <p className="mt-auto pt-2 text-right text-[13px] font-bold">Abonada</p>
      </div>
    </li>
  ));
}
