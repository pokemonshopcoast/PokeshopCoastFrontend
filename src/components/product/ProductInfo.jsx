'use client';
import { Truck, ShieldCheck, CreditCard } from 'lucide-react';
import Link from '@/components/ui/Link';
import { toParagraphs } from '@/domain/richText';

/**
 * Garantías y contenidos de los desplegables de la ficha (el desplegable es InfoSection.jsx).
 * Del navegador a propósito: los textos fijos viajan una sola vez en cada ficha guardada.
 */

export function TrustList({ trustLine }) {
  return (
    <ul className="mt-5 space-y-2.5 text-[13px] text-uns-muted">
      <li className="flex items-start gap-3"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-coast-red" /> {trustLine}</li>
      <li className="flex items-start gap-3"><Truck size={16} className="mt-0.5 shrink-0 text-coast-red" /> Envíos a todo el país o retiro en persona.</li>
      <li className="flex items-start gap-3"><CreditCard size={16} className="mt-0.5 shrink-0 text-coast-red" /> Mercado Pago en cuotas o transferencia.</li>
    </ul>
  );
}

export function DetailRows({ rows }) {
  const visible = rows.filter(([, value]) => value);
  if (!visible.length) return null;
  return (
    <dl className="divide-y divide-coast-line">
      {visible.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5 text-[13px]">
          <dt className="text-coast-gray">{label}</dt>
          <dd className="text-right font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Description({ text, fallback }) {
  const own = toParagraphs(text);
  const paragraphs = own.length ? own : fallback;
  return (
    <div className="space-y-3 text-[14px] leading-relaxed text-coast-gray">
      {paragraphs.map((p, index) => <p key={index} className="whitespace-pre-line">{p}</p>)}
    </div>
  );
}

export function ShippingInfo() {
  return (
    <div className="space-y-2 text-[14px] leading-relaxed text-coast-gray">
      <p>Enviamos a todo el país por correo, o retirás en persona en la costa.</p>
      <p>Pagás con Mercado Pago (tarjetas y cuotas) o por transferencia, con el precio de transferencia más bajo.</p>
      <Link href="/envios" className="inline-block font-semibold text-coast-ink underline underline-offset-4">Ver costos y tiempos de envío</Link>
    </div>
  );
}
