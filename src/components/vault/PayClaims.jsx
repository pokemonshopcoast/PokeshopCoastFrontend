'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { getServices } from '@/services/container';
import { countClaims, groupByAccount, withFreshLots } from '@/domain/vault';
import { buttonClass } from '@/components/ui/Button';
import ClaimPayment from './ClaimPayment';

function Thanks({ count, onClose }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center sm:px-10" role="status">
      <span className="result-pop text-emerald-600"><CheckCircle2 size={56} strokeWidth={1.5} /></span>
      <h2 id="pay-claims-title" className="mt-5 font-heading text-[30px] font-bold leading-tight">¡Gracias! Ya {count > 1 ? 'los recibimos' : 'lo recibimos'}</h2>
      <p className="mt-3 max-w-sm text-[15px] text-coast-gray">{count > 1 ? 'Tus pagos quedan' : 'Tu pago queda'} en revisión. Apenas {count > 1 ? 'los' : 'lo'} confirmemos te avisamos en la campanita y por mail, y vas a poder pedir el envío.</p>
      <button type="button" onClick={onClose} className={buttonClass({ size: 'lg', className: 'mt-8' })}>Volver a mi vault</button>
    </div>
  );
}

/**
 * Pagar las claims. Cada cuenta es una transferencia aparte, con su monto, sus datos y su
 * comprobante; las de una misma cuenta se suman. Se puede mandar uno ahora y el otro después:
 * `onSent` recibe el vault ya actualizado con cada envío.
 */
export default function PayClaims({ lots: payable, initial, onSent, onClose }) {
  const ref = useRef(null);
  // Al mandar un comprobante sus claims dejan de estar «por pagar»: acá se siguen viendo las mismas.
  const [lots, setLots] = useState(() => {
    const keys = new Set(payable.filter((lot) => initial.includes(lot.id)).map((lot) => lot.pay_to?.key));
    return payable.filter((lot) => keys.has(lot.pay_to?.key));
  });
  const [chosen, setChosen] = useState(initial);
  const [sent, setSent] = useState({}); // key → claims que ya mandó
  const [sending, setSending] = useState('');
  const [drafts, setDrafts] = useState({}); // comprobantes subidos que todavía no mandó
  const [leaving, setLeaving] = useState(false);

  const payments = groupByAccount(lots);
  const several = payments.length > 1;
  const left = payments.filter(({ key }) => !sent[key]).length;
  const unsent = payments.some(({ key }) => drafts[key] && !sent[key]);

  useEffect(() => { ref.current?.showModal(); }, []);

  const onDraft = useCallback((key, ready) => setDrafts((all) => (Boolean(all[key]) === ready ? all : { ...all, [key]: ready })), []);
  const toggle = (id) => setChosen((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const close = () => {
    if (sending) return;
    if (unsent && !leaving) setLeaving(true); else onClose();
  };
  const send = async (key, ids, token, amount) => {
    setSending(key);
    setLeaving(false);
    try {
      onSent(await getServices().vault.sendReceipt(ids, token, key, amount));
      setSent((all) => ({ ...all, [key]: ids }));
    } catch (error) {
      toast.error(error.message);
      if (error.status === 409) await refresh();
    } finally {
      setSending('');
    }
  };
  /** Algo cambió mientras pagaba (la cuenta, o ya estaba paga): se muestra como está ahora, sin perder lo subido. */
  const refresh = async () => {
    try {
      const vault = await getServices().vault.get();
      onSent(vault);
      const fresh = withFreshLots(lots, vault.lots, Object.values(sent).flat());
      if (fresh.length) setLots(fresh); else onClose();
    } catch { /* queda lo que veía: puede reintentar */ }
  };

  return (
    <dialog ref={ref} className={`transfer-step ${several && left ? `is-split is-${payments.length}` : ''}`} aria-labelledby="pay-claims-title" onCancel={(e) => { e.preventDefault(); close(); }}>
      {!left ? <Thanks count={payments.length} onClose={onClose} /> : (
        <>
          <div className="shrink-0 border-b border-coast-line px-5 py-4 sm:px-7">
            <button type="button" onClick={close} disabled={Boolean(sending)} className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-uns-muted hover:text-coast-ink">
              <ArrowLeft size={14} /> Volver
            </button>
          </div>
          {leaving && unsent && (
            <div className="pay-leaving" role="alert">
              <p><b>Te falta enviar un comprobante.</b> Lo subiste, pero todavía no nos llegó.</p>
              <span>
                <button type="button" autoFocus onClick={() => setLeaving(false)} className={buttonClass({ size: 'sm' })}>Seguir acá</button>
                <button type="button" onClick={onClose} className={buttonClass({ size: 'sm', variant: 'outline' })}>Salir igual</button>
              </span>
            </div>
          )}
          <div className="pay-body">
            <h2 id="pay-claims-title" className="font-heading text-[26px] font-bold leading-tight sm:text-[32px]">Pagá tus claims</h2>
            {several && (
              <p className="pay-notice">
                <b>Tenés claims de distintos momentos: son {payments.length} transferencias.</b>{' '}
                Cada una va a su cuenta, por su monto y con su comprobante. Podés mandar una ahora y {payments.length > 2 ? 'las otras' : 'la otra'} después.
              </p>
            )}
            <div className="pay-columns">
              {payments.map((payment, index) => (
                <ClaimPayment
                  key={payment.key} payment={payment} chosen={chosen} onToggle={toggle} onSend={send} onDraft={onDraft}
                  step={several ? `Pago ${index + 1} de ${payments.length}` : ''} sent={sent[payment.key]} busy={Boolean(sending)} sending={sending === payment.key}
                />
              ))}
            </div>
          </div>
          {several && left < payments.length && (
            <p className="shrink-0 border-t border-coast-line px-5 py-3 text-[14px] font-semibold sm:px-7" role="status">
              Recibimos {countClaims(Object.values(sent).flat().length)}. {left > 1 ? `Te faltan ${left} transferencias.` : 'Te falta 1 transferencia.'}
            </p>
          )}
        </>
      )}
    </dialog>
  );
}
