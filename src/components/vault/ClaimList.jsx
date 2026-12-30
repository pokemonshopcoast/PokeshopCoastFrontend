'use client';
import { useState } from 'react';
import { ChevronDown, Clock, Package } from 'lucide-react';
import { countCards, shortDate } from '@/domain/vault';
import { Card } from '@/components/account/ui';
import Thumb from '@/components/ui/Thumb';

/**
 * Los claims en renglones, para pagar y para mandar. Todos usan las mismas columnas
 * de ancho fijo (.claim-row): casilla · fotos · claim · estado · monto · flecha. Así
 * queda alineado tenga una carta o veinte.
 */
export function ClaimList({ children, all }) {
  return (
    <Card as="div" className="overflow-hidden">
      {all && (
        <label className="claim-all">
          <Checkbox checked={all.checked} some={all.some} onChange={all.onChange} />
          {all.label}
        </label>
      )}
      <ul className="divide-y divide-uns-hairline">{children}</ul>
    </Card>
  );
}

/** `some`: hay algo elegido pero no todo. */
function Checkbox({ checked, some = false, onChange, label }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      ref={(input) => { if (input) input.indeterminate = some && !checked; }}
      className="claim-check"
    />
  );
}

/** `payTo`: a qué cuenta se paga. `alert`: algo para resolver, siempre a la vista. `check`: { checked, some, onChange }. Sin casilla: ya mandó el comprobante, o ya va en un pedido (`sent`). */
export function ClaimRow({ date, cards, note, payTo, alert, status, amount, check, sent = false, children }) {
  const [open, setOpen] = useState(false);
  const Icon = sent ? Package : Clock;
  const title = `Claim del ${shortDate(date)}`;
  return (
    <li aria-label={title}>
      <div className="flex items-stretch">
        {check
          ? <label className="claim-row__check"><Checkbox {...check} label={`Seleccionar la ${title.toLowerCase()}`} /></label>
          : <span className="claim-row__check text-coast-mist"><Icon size={18} aria-hidden="true" /></span>}
        <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="claim-row">
          <span className="claim-row__photos" aria-hidden="true">
            {cards.slice(0, 3).map((card) => <Thumb key={card.id} src={card.image_url} className="h-11 w-8 rounded-sm border-2 border-white bg-uns-stage object-contain" />)}
          </span>
          <span className="claim-row__title">
            <span className="block text-[15px] font-bold">{title}</span>
            <span className="block text-[13px] leading-snug text-uns-muted">{countCards(cards.length)}{note && ` · ${note}`}</span>
            {payTo && <span className="block break-words text-[13px] leading-snug text-uns-muted">Transferí a <b className="font-semibold text-coast-ink">{payTo}</b></span>}
          </span>
          <span className="claim-row__status">{status}</span>
          <span className="claim-row__amount">{amount}</span>
          <ChevronDown size={18} className={`claim-row__arrow ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>
      {alert && <p className="claim-row__alert">{alert}</p>}
      {open && <div className="border-t border-uns-hairline bg-uns-bg p-4 sm:p-5">{children}</div>}
    </li>
  );
}
