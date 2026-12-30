'use client';
import { useState } from 'react';
import { formatPrice, toNumber } from '@/domain/money';
import { dueText, LOT_STATUS } from '@/domain/vault';
import { Pill } from '@/components/account/ui';
import Button from '@/components/ui/Button';
import Thumb from '@/components/ui/Thumb';
import { TransferData } from '@/components/checkout/transferParts';
import { ClaimList, ClaimRow } from './ClaimList';

function UnpaidCards({ cards }) {
  return (
    <ul className="space-y-3">
      {cards.map((card) => (
        <li key={card.id} className="flex items-center gap-3">
          <Thumb src={card.image_url} className="h-[42px] w-[30px] shrink-0 rounded-[3px] bg-uns-stage object-contain" />
          <span className="min-w-0 flex-1">
            <span className="block break-words text-[14px] leading-snug font-semibold">{card.name}</span>
            <span className="block break-words text-[12px] text-uns-muted">{card.detail}</span>
          </span>
          <span className="shrink-0 text-[14px] font-bold tabular-nums">{formatPrice(card.price)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Lo que debe. Vienen todas marcadas: se destilda la que deja para después y se paga junto. */
export default function UnpaidClaims({ lots, onPay }) {
  const [later, setLater] = useState([]);
  const payable = lots.filter((lot) => lot.status !== 'review');
  const chosen = payable.filter((lot) => !later.includes(lot.id));
  const total = chosen.reduce((sum, lot) => sum + toNumber(lot.total), 0);
  const toggle = (id) => setLater((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const all = payable.length > 1 && {
    label: 'Seleccionar todas', checked: chosen.length === payable.length, some: chosen.length > 0,
    onChange: () => setLater(chosen.length === payable.length ? payable.map((lot) => lot.id) : []),
  };

  return (
    <section aria-labelledby="vault-unpaid">
      <div className="vault-head">
        <h2 id="vault-unpaid">{payable.length ? 'Pendientes de pago' : 'Pagos en revisión'}</h2>
        {payable.length > 0 && (
          <Button variant="accent" disabled={!chosen.length} onClick={() => onPay(chosen.map((lot) => lot.id))}>
            {chosen.length ? `Pagar ${formatPrice(total)}` : 'Seleccioná una claim'}
          </Button>
        )}
      </div>
      <ClaimList all={all}>
        {lots.map((lot) => {
          const { label, tone } = LOT_STATUS[lot.status];
          const review = lot.status === 'review';
          return (
            <ClaimRow
              key={lot.id} date={lot.date} cards={lot.cards} note={review ? '' : dueText(lot)} payTo={lot.pay_to?.alias || lot.pay_to?.cbu}
              alert={lot.rejection && <><b>Rechazamos tu comprobante:</b> {lot.rejection.replace(/\.$/, '')}. Podés mandar otro.</>} status={<Pill tone={tone}>{label}</Pill>} amount={formatPrice(lot.total)}
              check={!review && { checked: chosen.includes(lot), onChange: () => toggle(lot.id) }}
            >
              <UnpaidCards cards={lot.cards} />
              {lot.pay_to && <TransferData transfer={lot.pay_to} amount={formatPrice(lot.total)} />}
            </ClaimRow>
          );
        })}
      </ClaimList>
    </section>
  );
}
