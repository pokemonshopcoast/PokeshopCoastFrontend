'use client';
import { useEffect, useId, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { formatPrice, toNumber } from '@/domain/money';
import { countCards, shortDate } from '@/domain/vault';
import { whatsappLink } from '@/config/site';
import Button, { buttonClass } from '@/components/ui/Button';
import { ReceiptPicker, TransferData } from '@/components/checkout/transferParts';
import { useReceipt } from '@/components/checkout/useReceipt';

/** Una transferencia: qué claims paga, el monto exacto, a qué cuenta y su comprobante. `step`: «Pago 1 de 2», si hay más de una. */
export default function ClaimPayment({ payment, chosen, step, sent, busy, sending, onToggle, onSend, onDraft }) {
  const { key, account, lots } = payment;
  const title = useId();
  const { receipt, pickReceipt } = useReceipt();
  const ready = receipt.status === 'ready';
  const mine = lots.filter((lot) => (sent || chosen).includes(lot.id));
  const add = (amountOf) => mine.reduce((sum, lot) => sum + toNumber(amountOf(lot)), 0);
  const total = formatPrice(add((lot) => lot.total));
  // Lo que veía al subir el comprobante: es lo que transfirió, aunque después le sumen una carta a la claim.
  const [paid, setPaid] = useState({});
  const pick = (file) => {
    setPaid(Object.fromEntries(lots.map((lot) => [lot.id, lot.total])));
    return pickReceipt(file);
  };
  const send = () => onSend(key, mine.map((lot) => lot.id), receipt.data.token, add((lot) => paid[lot.id] ?? lot.total).toFixed(2));

  useEffect(() => { onDraft(key, ready); }, [key, ready, onDraft]);

  if (sent) {
    return (
      <section className="pay-column is-sent" aria-labelledby={title} role="status">
        <CheckCircle2 size={36} strokeWidth={1.6} className="text-emerald-600" aria-hidden="true" />
        <h3 id={title} className="mt-3 text-[15px] font-bold">{step}: comprobante enviado</h3>
        <p className="mt-1 font-heading text-[24px] font-bold">{total}</p>
        <p className="mt-1 text-[13px] text-uns-muted">{mine.map((lot) => `Claim del ${shortDate(lot.date)}`).join(', ')}. Queda en revisión y te avisamos.</p>
      </section>
    );
  }
  return (
    <section className="pay-column" aria-labelledby={step ? title : undefined} aria-label={step ? undefined : 'Tu pago'}>
      {step && <h3 id={title} className="pay-step">{step}</h3>}
      {(step || lots.length > 1) && (
        <ul className="divide-y divide-uns-hairline border border-coast-line">
          {lots.map((lot) => {
            const text = (
              <>
                <span className="min-w-0 flex-1 text-[14px] font-semibold">Claim del {shortDate(lot.date)} <span className="font-normal text-uns-muted">· {countCards(lot.cards.length)}</span></span>
                <span className="text-[14px] font-bold tabular-nums">{formatPrice(lot.total)}</span>
              </>
            );
            return (
              <li key={lot.id}>
                {lots.length > 1 ? (
                  <label className="flex min-h-[52px] cursor-pointer items-center gap-3 px-4 py-2.5">
                    <input type="checkbox" checked={chosen.includes(lot.id)} onChange={() => onToggle(lot.id)} disabled={busy} className="h-4 w-4 shrink-0 accent-black" />
                    {text}
                  </label>
                ) : <p className="flex min-h-[52px] items-center gap-3 px-4 py-2.5">{text}</p>}
              </li>
            );
          })}
        </ul>
      )}
      <div className={`flex items-end justify-between gap-4 bg-coast-ink px-5 py-4 text-white ${step || lots.length > 1 ? 'mt-4' : ''}`}>
        <span className="text-[13px] font-bold text-white/80">Total a transferir</span>
        <span className="font-heading text-[30px] font-bold leading-none tabular-nums">{total}</span>
      </div>

      {account ? <TransferData transfer={account} /> : (
        <div className="mt-5 border border-coast-line p-5 text-[14px]">
          <p>Pedinos los datos para transferir por WhatsApp.</p>
          <Button href={whatsappLink('Hola! Quiero pagar mis claims, ¿me pasás los datos para transferir?')} variant="outline" size="sm" className="mt-3" target="_blank" rel="noopener noreferrer">Pedir los datos</Button>
        </div>
      )}

      <div className="mt-5" role="group" aria-label={step ? `Comprobante del ${step.toLowerCase()}` : 'Comprobante'}>
        <p className="mb-3 text-[14px] font-bold">{step ? 'Subí el comprobante de esta transferencia' : 'Si transferiste, subí el comprobante'}</p>
        {!step && <p className="-mt-2 mb-3 text-[13px] text-uns-muted">¿Ya nos pagaste de otra forma? No hace falta que subas nada.</p>}
        <ReceiptPicker receipt={receipt} onPick={pick} disabled={sending} />
      </div>
      <div className="pay-send">
        <button type="button" onClick={send} disabled={!ready || !mine.length || busy} className={buttonClass({ size: 'lg', block: true })}>
          {sending ? 'Enviando…' : 'Enviar comprobante'}
        </button>
      </div>
    </section>
  );
}
