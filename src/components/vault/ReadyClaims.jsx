'use client';
import { useCartStore } from '@/store/cartStore';
import { claimsToShip, countCards } from '@/domain/vault';
import Button from '@/components/ui/Button';
import { ClaimList, ClaimRow } from './ClaimList';
import { SelectableCard } from './VaultCard';

/** Lo pago: se marca el claim entero, varios juntos o carta por carta, y va en un solo envío. */
export default function ReadyClaims({ lots }) {
  const selection = useCartStore((s) => s.vault);
  const setVault = useCartStore((s) => s.setVault);
  const toggleVault = useCartStore((s) => s.toggleVault);
  const toggleClaim = useCartStore((s) => s.toggleClaim);
  const claims = claimsToShip(lots);
  const cards = claims.flatMap((claim) => claim.cards);
  const chosen = new Set(selection.map((card) => card.id));
  const allChosen = cards.every((card) => chosen.has(card.id));
  const all = { label: 'Elegir todas', checked: allChosen, some: chosen.size > 0, onChange: () => setVault(allChosen ? [] : cards) };

  return (
    <section aria-labelledby="vault-ready">
      <div className="vault-head">
        <h2 id="vault-ready">Listas para mandar</h2>
        <p>Marcá los claims que querés recibir juntos y pagás un solo envío.</p>
      </div>
      <ClaimList all={all}>
        {claims.map((claim) => {
          const count = claim.cards.filter((card) => chosen.has(card.id)).length;
          const whole = count === claim.cards.length;
          return (
            <ClaimRow
              key={claim.date} date={claim.date} cards={claim.cards} defaultOpen={claims.length === 1}
              status={count > 0 && <span className="text-[13px] font-semibold">{whole ? 'Va en el envío' : `Van ${count} de ${claim.cards.length}`}</span>}
              check={{ checked: whole, some: count > 0, onChange: () => toggleClaim(claim.cards) }}
            >
              <div className="vault-grid">
                {claim.cards.map((card) => <SelectableCard key={card.id} card={card} selected={chosen.has(card.id)} onToggle={toggleVault} />)}
              </div>
            </ClaimRow>
          );
        })}
      </ClaimList>
      {selection.length > 0 && (
        <div className="vault-bar" role="status">
          <p>{countCards(selection.length)} para mandar</p>
          <Button href="/tienda" variant="outline">Sumar productos</Button>
          <Button href="/checkout">Elegir envío</Button>
        </div>
      )}
    </section>
  );
}
