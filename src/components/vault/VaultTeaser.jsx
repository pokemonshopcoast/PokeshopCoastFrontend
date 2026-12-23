'use client';
import { ArrowRight } from 'lucide-react';
import Link from '@/components/ui/Link';
import Thumb from '@/components/ui/Thumb';
import { getServices } from '@/services/container';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/domain/money';
import { countCards, summarizeVault } from '@/domain/vault';

/** El vault en el resumen de la cuenta. Sin cartas no aparece. */
export default function VaultTeaser() {
  const { data } = useAsync(() => getServices().vault.get(), []);
  const { unpaid, owed, available } = summarizeVault(data?.lots);
  const cards = [...available, ...unpaid.flatMap((lot) => lot.cards)];
  if (!cards.length) return null;
  return (
    <Link href="/cuenta/vault" className="account-enter group flex items-center gap-4 rounded-2xl bg-coast-ink p-4 text-white md:gap-6 md:p-6">
      <span className="flex shrink-0 -space-x-7 md:-space-x-8" aria-hidden="true">
        {cards.slice(0, 3).map((card) => <Thumb key={card.id} src={card.image_url} className="h-[72px] w-[52px] rounded border-2 border-coast-ink bg-uns-stage object-contain md:h-24 md:w-[68px]" />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-heading text-[20px] font-bold leading-tight md:text-[26px]">Tu vault: {countCards(cards.length)}</span>
        <span className="mt-1 block text-[13px] text-white/75 md:text-[14px]">
          {owed > 0 ? `Tenés ${formatPrice(owed)} pendientes de pago` : available.length ? 'Tus claims abonadas están listas para enviar' : 'Estamos verificando tu comprobante'}
        </span>
      </span>
      <ArrowRight size={20} className="shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}
