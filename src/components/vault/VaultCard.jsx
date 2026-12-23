'use client';
import { useState } from 'react';
import { Check } from 'lucide-react';
import Link from '@/components/ui/Link';
import { CARD_STATUS } from '@/domain/vault';

/** La carta como en un binder: la foto manda. Sin foto (o si no carga), el nombre ocupa su lugar. */
function CardArt({ card }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="vault-card__art">
      {card.image_url && !failed
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={card.image_url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
        : <span className="vault-card__blank">{card.name}</span>}
    </span>
  );
}

function Caption({ card, note }) {
  return (
    <span className="mt-2 block min-w-0 text-left">
      <span className="block truncate text-[13px] font-bold leading-tight">{card.name}</span>
      <span className="block truncate text-[12px] text-uns-muted">{note || card.detail || ' '}</span>
    </span>
  );
}

/** Carta paga: un toque la suma (o la saca) del envío. */
export function SelectableCard({ card, selected, onToggle }) {
  return (
    <button type="button" aria-pressed={selected} aria-label={card.name} onClick={() => onToggle(card)} className={`vault-card ${selected ? 'is-selected' : ''}`}>
      <CardArt card={card} />
      <span className="vault-card__check" aria-hidden="true"><Check size={15} strokeWidth={3.2} /></span>
      <Caption card={card} />
    </button>
  );
}

/** Carta que ya salió (o está por salir): lleva a su pedido. */
export function SentCard({ card }) {
  return (
    <Link href={card.order_code ? `/cuenta/pedidos/${card.order_code}` : '/cuenta/pedidos'} className="vault-card is-sent">
      <CardArt card={card} />
      <Caption card={card} note={CARD_STATUS[card.status]} />
    </Link>
  );
}
