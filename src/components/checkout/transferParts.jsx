'use client';
/** Piezas de un pago por transferencia: los datos para copiar y el comprobante. Las usan el checkout y el vault. */
import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, FileText, Landmark, UploadCloud, X } from 'lucide-react';

const MAX_MB = 10;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf';

function CopyRow({ label, value, strong = false }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* el dato igual queda a la vista para copiarlo a mano */
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 border-b border-coast-line py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-uns-muted">{label}</p>
        <p className={`break-all ${strong ? `font-bold ${value.length > 20 ? 'text-[15px] tabular-nums' : 'text-[17px] tracking-wide'}` : 'text-[14px] font-semibold'}`}>{value}</p>
      </div>
      <button
        type="button"
        onClick={copy}
        className={`flex h-9 shrink-0 items-center gap-1.5 border px-3 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
          copied ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-coast-ink hover:bg-coast-ink hover:text-white'
        }`}
        aria-label={`Copiar ${label}`}
      >
        {copied ? <><Check size={14} /> Copiado</> : <><Copy size={13} /> Copiar</>}
      </button>
    </div>
  );
}

/** `amount`: el monto escrito, si no se ve en otro lado. */
export function TransferData({ transfer, amount }) {
  return (
    <section className="mt-5 border border-coast-line bg-white px-4 sm:px-5" aria-label="Datos para transferir">
      <p className="flex items-center gap-2 pt-4 text-[12px] font-bold uppercase tracking-[0.08em]"><Landmark size={15} /> Datos para transferir</p>
      {amount && <p className="flex items-baseline justify-between gap-3 border-b border-coast-line py-3 text-[14px]">Monto exacto <b className="font-heading text-[20px] tabular-nums">{amount}</b></p>}
      <CopyRow label="Alias" value={transfer?.alias} strong />
      <CopyRow label="CBU / CVU" value={transfer?.cbu} strong />
      <CopyRow label="Titular" value={transfer?.holder} />
      <CopyRow label="CUIT" value={transfer?.cuit} />
      <CopyRow label="Banco" value={transfer?.bank} />
    </section>
  );
}

/** Elegir, ver y reintentar el comprobante. `receipt` y `onPick` salen de useReceipt. */
export function ReceiptPicker({ receipt, onPick, disabled = false }) {
  const receiptFile = receipt?.file || null;
  const status = receipt?.status || 'idle';
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!receiptFile || !receiptFile.type?.startsWith('image/')) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(receiptFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [receiptFile]);

  const pick = (file) => {
    setError('');
    if (!file) return;
    const okType = ACCEPT.split(',').includes(file.type) || /\.(jpe?g|png|webp|heic|heif|pdf)$/i.test(file.name);
    if (!okType) return setError('Subí una foto (JPG, PNG, WEBP) o un PDF.');
    if (file.size > MAX_MB * 1024 * 1024) return setError(`El archivo supera los ${MAX_MB} MB.`);
    if (!file.size) return setError('El archivo está vacío. Elegí otro.');
    onPick(file);
  };

  return (
    <>
      {receiptFile ? (
        <div className={`receipt-card is-${status}`}>
          {preview
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={preview} alt="Comprobante" className="h-20 w-16 shrink-0 bg-white object-contain" />
            : <span className="flex h-20 w-16 shrink-0 items-center justify-center bg-white text-coast-red"><FileText size={28} /></span>}
          <div className="min-w-0 flex-1">
            {status === 'uploading' && (
              <p className="flex items-center gap-2 text-[14px] font-bold"><span className="transfer-spinner is-sm" aria-hidden="true" /> Subiendo comprobante…</p>
            )}
            {status === 'ready' && (
              <p className="flex items-center gap-1.5 text-[14px] font-bold text-emerald-800"><Check size={16} /> Comprobante recibido</p>
            )}
            {status === 'error' && (
              <p className="flex items-center gap-1.5 text-[14px] font-bold text-coast-red-dark"><AlertTriangle size={16} /> No se pudo subir</p>
            )}
            <p className="truncate text-[12px] text-uns-muted">{receiptFile.name}</p>
          </div>
          <button type="button" onClick={() => onPick(null)} disabled={disabled} className="flex h-9 w-9 shrink-0 items-center justify-center text-uns-muted hover:text-coast-ink" aria-label="Quitar comprobante">
            <X size={18} />
          </button>
        </div>
      ) : (
        <label
          className={`transfer-drop ${drag ? 'is-drag' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
        >
          <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          <UploadCloud size={28} className="text-coast-red" />
          <span className="text-[14px] font-bold">Subí la captura o el PDF</span>
          <span className="text-[12px] text-uns-muted">Tocá para elegirlo o arrastralo acá · hasta {MAX_MB} MB</span>
        </label>
      )}
      {(error || (status === 'error' && receipt?.error)) && (
        <div className="receipt-error" role="alert">
          <AlertTriangle size={18} className="shrink-0" />
          <div>
            <p className="font-bold">{error || receipt.error}</p>
            {status === 'error' && !error && (
              <button type="button" onClick={() => onPick(receiptFile)} className="mt-1 font-bold underline underline-offset-2">Reintentar</button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
