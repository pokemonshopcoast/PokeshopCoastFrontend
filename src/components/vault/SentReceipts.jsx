'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { getServices } from '@/services/container';
import { formatPrice } from '@/domain/money';
import { PAYMENT_STATUS, shortDate } from '@/domain/vault';
import { Card, Collapsible, Pill } from '@/components/account/ui';
import { buttonClass } from '@/components/ui/Button';

/** El archivo va con la sesión, así que se baja y recién ahí se abre. La pestaña se abre en el clic: después la bloquean. */
async function openReceipt(id) {
  const tab = window.open('', '_blank');
  try {
    const url = URL.createObjectURL(await getServices().vault.getReceipt(id));
    if (tab) tab.location.href = url; else window.location.assign(url);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    tab?.close();
    toast.error(error.message);
  }
}

/** Los comprobantes que mandó: uno por transferencia, cada uno con su estado. */
export default function SentReceipts({ payments }) {
  const [opening, setOpening] = useState(0);
  const open = async (id) => {
    setOpening(id);
    await openReceipt(id);
    setOpening(0);
  };
  return (
    <Collapsible title="Tus comprobantes" meta={`(${payments.length})`} defaultOpen={payments.some((payment) => payment.status !== 'approved')}>
      <Card as="ul" className="divide-y divide-uns-hairline overflow-hidden">
        {payments.map((payment) => {
          const { label, tone } = PAYMENT_STATUS[payment.status];
          const claims = `${payment.dates.length > 1 ? 'Claims' : 'Claim'} del ${payment.dates.map(shortDate).join(', ')}`;
          return (
            <li key={payment.id} className="receipt-row" aria-label={`Comprobante de ${formatPrice(payment.amount)}`}>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold">{claims}</span>
                {payment.alias && <span className="block break-all text-[13px] text-uns-muted">A {payment.alias}</span>}
                {payment.status === 'rejected' && payment.reason && <span className="block break-words text-[13px] text-coast-red-dark">{payment.reason}</span>}
              </span>
              <span className="receipt-row__status"><Pill tone={tone}>{label}</Pill></span>
              <span className="receipt-row__amount">{formatPrice(payment.amount)}</span>
              <button type="button" onClick={() => open(payment.id)} disabled={opening === payment.id} aria-label={`Ver el comprobante de ${formatPrice(payment.amount)}`} className={buttonClass({ size: 'sm', variant: 'outline' })}>Ver</button>
            </li>
          );
        })}
      </Card>
    </Collapsible>
  );
}
