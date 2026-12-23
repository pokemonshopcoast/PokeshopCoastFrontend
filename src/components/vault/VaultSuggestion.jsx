'use client';
import { useEffect, useState } from 'react';
import { getServices } from '@/services/container';
import { useCartStore } from '@/store/cartStore';
import { useSession } from '@/components/auth/SessionProvider';
import { availableCards, countCards } from '@/domain/vault';
import Thumb from '@/components/ui/Thumb';

/**
 * «Tenés cartas en tu vault»: las suma todas a este envío con un toque. Consulta
 * solo con sesión y cuando se ve (`active`), y desaparece si ya están todas.
 */
export default function VaultSuggestion({ active = true, className = '' }) {
  const { status } = useSession();
  const selection = useCartStore((s) => s.vault);
  const setVault = useCartStore((s) => s.setVault);
  const [cards, setCards] = useState([]);
  const enabled = active && status === 'authenticated';

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    getServices().vault.get().then(({ lots }) => alive && setCards(availableCards(lots))).catch(() => {});
    return () => { alive = false; };
  }, [enabled]);

  const missing = enabled ? cards.filter((card) => !selection.some((chosen) => chosen.id === card.id)) : [];
  if (!missing.length) return null;
  return (
    <div className={`flex items-center gap-3 bg-coast-cream p-3 ${className}`}>
      <span className="flex shrink-0 -space-x-5" aria-hidden="true">
        {missing.slice(0, 2).map((card) => <Thumb key={card.id} src={card.image_url} className="h-12 w-[34px] rounded-sm border border-white bg-uns-stage object-contain" />)}
      </span>
      <p className="min-w-0 flex-1 text-[13px] leading-snug">
        <strong className="block">Tenés {countCards(missing.length)}{selection.length ? ' más' : ''} en tu vault</strong>
        Mandalas en este envío.
      </p>
      <button type="button" onClick={() => setVault(cards)} className="min-h-[40px] shrink-0 border border-black bg-white px-3 text-[12px] font-bold transition-colors duration-300 hover:bg-black hover:text-white">
        Sumar todas
      </button>
    </div>
  );
}
