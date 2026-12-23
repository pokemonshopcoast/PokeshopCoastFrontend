'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { formatPrice } from '@/domain/money';
import { buttonClass } from '@/components/ui/Button';
import { ReceiptPicker, TransferData } from './transferParts';

// Pausa breve al abrir: da la sensación de que algo se preparó (no es un spinner eterno).
const PREPARE_MS = 1100;

/**
 * Paso final de la transferencia: el total, los datos para transferir y el
 * comprobante, que es opcional: subirlo agiliza la entrega; sin él, el pago se
 * coordina con la tienda. La orden recién se crea al confirmar (antes no hay pedido).
 *
 * `receipt`: { status: idle|uploading|ready|error, file, error } — el comprobante se
 * sube apenas se elige (validación en vivo). Mientras sube no se puede confirmar.
 */
export default function TransferStep({ open, total, transfer, receipt, onPickReceipt, submitting, onConfirm, onBack }) {
  const status = receipt?.status || 'idle';
  const withReceipt = status === 'ready' || status === 'uploading';
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) {
      setReady(false);
      return undefined;
    }
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setReady(true), reduced ? 0 : PREPARE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="transfer-step"
      aria-labelledby="transfer-title"
      onCancel={(e) => { e.preventDefault(); if (!submitting) onBack(); }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-coast-line px-5 py-4 sm:px-7">
        <button type="button" onClick={onBack} disabled={submitting} className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-uns-muted hover:text-coast-ink">
          <ArrowLeft size={14} /> Volver
        </button>
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-uns-muted"><Lock size={12} /> Último paso</p>
      </div>

      {!ready && (
        <div className="transfer-prepare" role="status" aria-live="polite">
          <span className="transfer-spinner" aria-hidden="true" />
          <p className="text-[15px] font-bold">Preparando tu pago…</p>
          <p className="text-[12px] text-uns-muted">Un segundo, estamos armando los datos para transferir.</p>
          <span className="transfer-progress" aria-hidden="true"><span /></span>
        </div>
      )}

      {submitting && (
        <div className="transfer-busy" role="status" aria-live="assertive">
          <span className="transfer-spinner" aria-hidden="true" />
          <p className="text-[15px] font-bold">Generando tu pedido…</p>
          <p className="text-[12px] text-uns-muted">Estamos reservando tus productos.</p>
        </div>
      )}

      <div className={`overflow-y-auto px-5 py-5 sm:px-7 sm:py-6 ${ready ? 'transfer-reveal' : 'hidden'}`}>
        <h2 id="transfer-title" className="font-heading text-[26px] font-bold leading-tight sm:text-[32px]">Transferí o coordiná el pago</h2>

        <div className="mt-4 flex items-end justify-between gap-4 bg-coast-ink px-5 py-4 text-white">
          <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-white/70">Total a transferir</span>
          <span className="font-heading text-[30px] font-bold leading-none">{formatPrice(total)}</span>
        </div>

        <TransferData transfer={transfer} />

        <section className="mt-5" aria-label="Comprobante">
          <p className="text-[12px] font-bold uppercase tracking-[0.08em]">
            Comprobante de la transferencia <span className="text-uns-muted">(opcional)</span>
          </p>
          <p className="mb-3 mt-1 text-[13px] leading-relaxed">Subir el comprobante agiliza los tiempos de entrega.</p>
          <ReceiptPicker receipt={receipt} onPick={onPickReceipt} disabled={submitting} />
        </section>

        <p className="mt-4 text-[12px] leading-relaxed text-uns-muted">
          Al confirmar se genera tu pedido y te reservamos los productos. Te avisamos por mail apenas confirmemos el pago.
        </p>
      </div>

      <div className={`border-t border-coast-line px-5 py-4 sm:px-7 ${ready ? 'transfer-reveal-block' : 'hidden'}`}>
        {withReceipt ? (
          <button type="button" onClick={onConfirm} disabled={status !== 'ready' || submitting} className={buttonClass({ size: 'lg', block: true })}>
            <Lock size={14} /> {submitting ? 'Generando tu pedido…' : 'Confirmar pedido'}
          </button>
        ) : (
          <button type="button" onClick={onConfirm} disabled={submitting} className={buttonClass({ variant: 'outline', size: 'lg', block: true })}>
            {submitting ? 'Generando tu pedido…' : 'Avanzar sin comprobante'}
          </button>
        )}
        {status !== 'ready' && (
          <p className="mt-2 text-center text-[12px] text-uns-muted">
            {status === 'uploading' ? 'Esperá a que termine de subir el comprobante.' : 'Coordinás el pago con la tienda después de confirmar. Si ya transferiste, subí el comprobante arriba.'}
          </p>
        )}
      </div>
    </dialog>
  );
}
