import { CARD_STATUS, claimsSent } from '@/domain/vault';
import { Collapsible } from '@/components/account/ui';
import Button from '@/components/ui/Button';
import { ClaimList, ClaimRow } from './ClaimList';
import { CardGrid } from './VaultCard';

/** Las claims que ya van en un pedido, con el acceso para seguirlo. */
export default function SentClaims({ lots, defaultOpen }) {
  const claims = claimsSent(lots);
  return (
    <Collapsible title="Claims enviadas" meta={`(${claims.length})`} defaultOpen={defaultOpen}>
      <ClaimList>
        {claims.map((claim) => (
          <ClaimRow key={claim.key} date={claim.date} cards={claim.cards} sent status={<span className="text-[13px] font-semibold">{CARD_STATUS[claim.status]}</span>}>
            <CardGrid cards={claim.cards} />
            <Button href={claim.order_code ? `/cuenta/pedidos/${claim.order_code}` : '/cuenta/pedidos'} variant="outline" size="sm" className="mt-5">Ver pedido</Button>
          </ClaimRow>
        ))}
      </ClaimList>
    </Collapsible>
  );
}
