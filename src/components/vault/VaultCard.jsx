'use client';
import { useState } from 'react';

/** La carta como en un binder: la foto manda. Sin foto (o si no carga), el nombre ocupa su lugar. */
export default function VaultCard({ card }) {
  const [failed, setFailed] = useState(false);
  return (
    <li className="vault-card">
      <span className="vault-card__art">
        {card.image_url && !failed
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={card.image_url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
          : <span className="vault-card__blank" aria-hidden="true">{card.name}</span>}
      </span>
      <span className="mt-2 block truncate text-[13px] font-bold leading-tight">{card.name}</span>
      <span className="block truncate text-[12px] text-uns-muted">{card.detail || '\u00a0'}</span>
    </li>
  );
}

export function CardGrid({ cards }) {
  return <ul className="vault-grid">{cards.map((card) => <VaultCard key={card.id} card={card} />)}</ul>;
}
