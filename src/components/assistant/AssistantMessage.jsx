'use client';
/* eslint-disable @next/next/no-img-element -- miniaturas del bucket, ya optimizadas */
import { ArrowRight, RotateCcw } from 'lucide-react';
import WhatsappIcon from '@/components/layout/WhatsappIcon';
import Link from '@/components/ui/Link';
import { withReturn } from '@/domain/assistant';
import { formatPrice } from '@/domain/money';
import AnswerText from './AnswerText';
import ClaimList from './ClaimList';

function ProductCard({ product }) {
  const { name, href, image, badge, price, discount, over_budget: overBudget } = product;
  // "Charizard ex - 199/165 — SV: Scarlet & Violet 151": el set va abajo, más chico.
  const [title, set] = name.split(' — ');
  return (
    <Link href={href} className="assistant__product">
      <span className="assistant__photo">{image && <img src={image} alt="" loading="lazy" width={60} height={84} />}</span>
      <span className="assistant__pinfo">
        <span className="assistant__pname">{title}</span>
        {set && <span className="assistant__pset">{set}</span>}
        <span className="assistant__pmeta">
          <b>{formatPrice(price)}</b>
          {discount > 0 && <small>-{discount}%</small>}
          {badge && <em>{badge}</em>}
        </span>
        {overBudget && <span className="assistant__pover">Se pasa de tu presupuesto</span>}
      </span>
      <ArrowRight className="assistant__parrow" size={16} aria-hidden="true" />
    </Link>
  );
}

function ActionButton({ action }) {
  if (action.kind === 'whatsapp') {
    return (
      <a href={action.url} target="_blank" rel="noopener noreferrer" className="is-wa">
        <WhatsappIcon size={16} />
        {action.label}
      </a>
    );
  }
  // La página de ahora, con sus filtros: se lee al dibujar el botón, siempre en el navegador.
  return <Link href={withReturn(action.url, `${window.location.pathname}${window.location.search}`)}>{action.label}</Link>;
}

export default function AssistantMessage({ message, isLast, busy, onSettled, onRetry, onChip }) {
  if (message.role === 'user') {
    return (
      <div className="assistant__msg is-user" data-id={message.id}>
        <span className="sr-only">Vos: </span>
        <p>{message.text}</p>
      </div>
    );
  }
  const { products = [], actions = [], chips = [], claims = [] } = message;
  // Lo que acompaña a la respuesta entra cuando terminó de aparecer el texto.
  const ready = !message.live && !message.fresh;
  return (
    <div className={`assistant__msg is-bot${message.error ? ' is-error' : ''}`} data-id={message.id}>
      <span className="sr-only">Asistente: </span>
      <div className="assistant__bubble">
        <AnswerText text={message.text} animate={message.fresh} live={message.live} onSettled={() => onSettled(message.id)} />
      </div>
      {ready && products.length > 0 && (
        <ul className="assistant__products" aria-label={message.related ? 'Sugerencias' : 'Productos'}>
          {products.map((p) => (
            <li key={p.href}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
      {ready && claims.length > 0 && <ClaimList claims={claims} />}
      {ready && actions.length > 0 && (
        <div className="assistant__actions">
          {actions.map((a) => (
            <ActionButton key={a.url} action={a} />
          ))}
        </div>
      )}
      {ready && isLast && !busy && message.retry && (
        <button type="button" className="assistant__retry" onClick={() => onRetry(message)}>
          <RotateCcw size={15} aria-hidden="true" />
          Probar de nuevo
        </button>
      )}
      {ready && isLast && !busy && chips.length > 0 && (
        <div className="assistant__chips">
          {chips.map((chip) => (
            <button key={chip} type="button" onClick={() => onChip(chip)}>
              {chip}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
