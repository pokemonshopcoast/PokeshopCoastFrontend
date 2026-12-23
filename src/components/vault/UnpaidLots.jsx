'use client';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { formatPrice } from '@/domain/money';
import { countCards, dueText, LOT_STATUS, shortDate } from '@/domain/vault';
import { Card, Pill } from '@/components/account/ui';
import Thumb from '@/components/ui/Thumb';

function Lot({ lot }) {
  const [open, setOpen] = useState(false);
  const { label, tone } = LOT_STATUS[lot.status];
  return (
    <li>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 p-3.5 text-left md:gap-4 md:p-5">
        <span className="hidden shrink-0 -space-x-6 sm:flex" aria-hidden="true">
          {lot.cards.slice(0, 3).map((card) => <Thumb key={card.id} src={card.image_url} className="h-14 w-10 rounded border-2 border-white bg-uns-stage object-contain" />)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-bold md:text-[15px]">Claim del {shortDate(lot.date)}</span>
          <span className="block text-[12px] text-uns-muted md:text-[13px]">
            {countCards(lot.cards.length)}{lot.status !== 'review' && ` · ${dueText(lot)}`}
          </span>
          <span className="mt-1.5 block"><Pill tone={tone}>{label}</Pill></span>
        </span>
        <span className="whitespace-nowrap font-heading text-[20px] font-bold">{formatPrice(lot.total)}</span>
        <ChevronDown size={16} className={`shrink-0 text-coast-mist transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {lot.rejection && <p className="mx-3.5 mb-3.5 bg-coast-red-soft/50 px-3 py-2 text-[13px] text-coast-red-dark md:mx-5">Mandanos otro comprobante: {lot.rejection}</p>}
      {open && (
        <ul className="space-y-2.5 border-t border-uns-hairline bg-uns-bg p-3.5 md:px-5">
          {lot.cards.map((card) => (
            <li key={card.id} className="flex items-center gap-3">
              <Thumb src={card.image_url} className="h-14 w-10 shrink-0 bg-uns-stage object-contain" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">{card.name}</span>
                <span className="block truncate text-[12px] text-uns-muted">{card.detail}</span>
              </span>
              <span className="text-[13px] font-bold">{formatPrice(card.price)}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function UnpaidLots({ lots }) {
  return <Card as="ul" className="divide-y divide-uns-hairline overflow-hidden">{lots.map((lot) => <Lot key={lot.id} lot={lot} />)}</Card>;
}
