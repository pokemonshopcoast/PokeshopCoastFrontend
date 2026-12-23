'use client';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { getServices } from '@/services/container';
import { formatPrice, toNumber } from '@/domain/money';
import { countCards, shortDate } from '@/domain/vault';
import { whatsappLink } from '@/config/site';
import Button, { buttonClass } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { ReceiptPicker, TransferData } from '@/components/checkout/transferParts';
import { useReceipt } from '@/components/checkout/useReceipt';

/**
 * Pagar los claims: elige qué días paga, ve los datos y manda UN comprobante
 * por todo. `onSent` recibe el vault ya actualizado; acá queda el agradecimiento.
 */
function Thanks({ onClose }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center sm:px-10" role="status">
      <span className="result-pop text-emerald-600"><CheckCircle2 size={56} strokeWidth={1.5} /></span>
      <h2 id="pay-claims-title" className="mt-5 font-heading text-[30px] font-bold leading-tight">¡Gracias! Ya lo recibimos</h2>
      <p className="mt-3 max-w-sm text-[15px] text-coast-gray">Tu pago queda en revisión. Apenas lo confirmemos te avisamos en la campanita y por mail, y vas a poder pedir el envío.</p>
      <button type="button" onClick={onClose} className={buttonClass({ size: 'lg', className: 'mt-8' })}>Volver a mi vault</button>
    </div>
  );
}

export default function PayClaims({ lots: initialLots, onSent, onClose }) {
  const ref = useRef(null);
  // Al mandar el comprobante dejan de estar «por pagar»: acá se siguen viendo los mismos.
  const [lots] = useState(initialLots);
  const [sent, setSent] = useState(false);
  const [chosen, setChosen] = useState(() => lots.map((lot) => lot.id));
  const [sending, setSending] = useState(false);
  const { receipt, pickReceipt } = useReceipt();
  const { data: config, loading } = useAsync(() => getServices().orders.getPaymentConfig(), []);
  const total = lots.filter((lot) => chosen.includes(lot.id)).reduce((sum, lot) => sum + toNumber(lot.total), 0);

  useEffect(() => { ref.current?.showModal(); }, []);

  const toggle = (id) => setChosen((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const send = async () => {
    setSending(true);
    try {
      const vault = await getServices().vault.sendReceipt(chosen, receipt.data.token);
      onSent(vault);
      setSent(true);
    } catch (error) {
      toast.error(error.message);
      setSending(false);
    }
  };

  return (
    <dialog ref={ref} className="transfer-step" aria-labelledby="pay-claims-title" onCancel={(e) => { e.preventDefault(); if (!sending) onClose(); }}>
      {sent ? <Thanks onClose={onClose} /> : (
      <>
      <div className="border-b border-coast-line px-5 py-4 sm:px-7">
        <button type="button" onClick={onClose} disabled={sending} className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-uns-muted hover:text-coast-ink">
          <ArrowLeft size={14} /> Volver
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
        <h2 id="pay-claims-title" className="font-heading text-[26px] font-bold leading-tight sm:text-[32px]">Pagá tus claims</h2>
        {lots.length > 1 && (
          <ul className="mt-4 divide-y divide-uns-hairline border border-coast-line">
            {lots.map((lot) => (
              <li key={lot.id}>
                <label className="flex min-h-[52px] cursor-pointer items-center gap-3 px-4 py-2.5">
                  <input type="checkbox" checked={chosen.includes(lot.id)} onChange={() => toggle(lot.id)} disabled={sending} className="h-4 w-4 shrink-0 accent-black" />
                  <span className="min-w-0 flex-1 text-[14px] font-semibold">
                    Claim del {shortDate(lot.date)} <span className="font-normal text-uns-muted">· {countCards(lot.cards.length)}</span>
                  </span>
                  <span className="text-[14px] font-bold">{formatPrice(lot.total)}</span>
                </label>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex items-end justify-between gap-4 bg-coast-ink px-5 py-4 text-white">
          <span className="text-[13px] font-bold text-white/80">Total a transferir</span>
          <span className="font-heading text-[30px] font-bold leading-none">{formatPrice(total)}</span>
        </div>

        {loading ? <Skeleton className="mt-5 h-52 w-full" /> : config?.transfer?.alias || config?.transfer?.cbu ? <TransferData transfer={config.transfer} /> : (
          <div className="mt-5 border border-coast-line p-5 text-[14px]">
            <p>Pedinos los datos para transferir por WhatsApp.</p>
            <Button href={whatsappLink('Hola! Quiero pagar mis claims, ¿me pasás los datos para transferir?')} variant="outline" size="sm" className="mt-3" target="_blank" rel="noopener noreferrer">Pedir los datos</Button>
          </div>
        )}

        <section className="mt-5" aria-label="Comprobante">
          <p className="mb-3 text-[14px] font-bold">Si transferiste, subí el comprobante</p>
          <p className="-mt-2 mb-3 text-[13px] text-uns-muted">¿Ya nos pagaste de otra forma? No hace falta que subas nada.</p>
          <ReceiptPicker receipt={receipt} onPick={pickReceipt} disabled={sending} />
        </section>
      </div>

      <div className="border-t border-coast-line px-5 py-4 sm:px-7">
        <button type="button" onClick={send} disabled={receipt.status !== 'ready' || !chosen.length || sending} className={buttonClass({ size: 'lg', block: true })}>
          {sending ? 'Enviando…' : 'Enviar comprobante'}
        </button>
      </div>
      </>
      )}
    </dialog>
  );
}
