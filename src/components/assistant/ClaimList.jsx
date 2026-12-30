import { Pill } from '@/components/account/ui';
import { formatPrice } from '@/domain/money';
import { countCards, dueText, LOT_STATUS, shortDate } from '@/domain/vault';

const REJECTED = { label: 'Comprobante rechazado', tone: 'red' };

/** Las claims de quien inició sesión: mismos estados, colores y fechas que en su vault. */
export default function ClaimList({ claims }) {
  return (
    <ul className="assistant__claims" aria-label="Tus claims">
      {claims.map((claim) => {
        const { label, tone } = claim.rejected ? REJECTED : LOT_STATUS[claim.status];
        const owed = claim.status !== 'paid' && claim.status !== 'review';
        return (
          <li key={`${claim.date}-${claim.status}-${claim.total}`} className={claim.rejected ? 'is-rejected' : undefined}>
            <span className="assistant__claim-date">Claim del {shortDate(claim.date)}</span>
            <b>{formatPrice(claim.total)}</b>
            <span className="assistant__claim-info">{[countCards(claim.units), owed && dueText(claim)].filter(Boolean).join(' · ')}</span>
            <Pill tone={tone}>{label}</Pill>
          </li>
        );
      })}
    </ul>
  );
}
