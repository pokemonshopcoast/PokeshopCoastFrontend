'use client';
import { useCartStore } from '@/store/cartStore';
import { claimsToShip, shipmentText } from '@/domain/vault';
import Button from '@/components/ui/Button';
import { ClaimList, ClaimRow } from './ClaimList';
import ShipmentProducts from './ShipmentProducts';
import { CardGrid } from './VaultCard';

/** Lo abonado: cada claim se envía entera; se pueden juntar varias en un solo envío. */
export default function ReadyClaims({ lots }) {
  const selection = useCartStore((s) => s.vault);
  const items = useCartStore((s) => s.items);
  const setVault = useCartStore((s) => s.setVault);
  const toggleClaim = useCartStore((s) => s.toggleClaim);
  const claims = claimsToShip(lots);
  const ids = new Set(selection.map((card) => card.id));
  const isChosen = (claim) => claim.cards.every((card) => ids.has(card.id));
  const chosen = claims.filter(isChosen);
  const allChosen = chosen.length === claims.length;
  const all = claims.length > 1 && {
    label: 'Seleccionar todas', checked: allChosen, some: chosen.length > 0,
    onChange: () => setVault(allChosen ? [] : claims.flatMap((claim) => claim.cards)),
  };

  return (
    <section aria-labelledby="vault-ready">
      <div className="vault-head">
        <h2 id="vault-ready">Tus claims abonadas</h2>
        <p>Seleccioná las que querés recibir. Cada claim se envía completa y podés reunir varias en un mismo envío, junto con productos de la tienda.</p>
      </div>
      <ClaimList all={all}>
        {claims.map((claim) => (
          <ClaimRow
            key={claim.date} date={claim.date} cards={claim.cards}
            status={isChosen(claim) && <span className="text-[13px] font-semibold">Seleccionada</span>}
            check={{ checked: isChosen(claim), onChange: () => toggleClaim(claim.cards) }}
          >
            <CardGrid cards={claim.cards} />
          </ClaimRow>
        ))}
      </ClaimList>
      {chosen.length > 0 && <ShipmentProducts />}
      {chosen.length > 0 && (
        <div className="vault-bar" role="status">
          <p><span className="block text-[12px] font-normal text-uns-muted">Tu envío</span>{shipmentText(selection, items)}</p>
          <Button href="/tienda" variant="outline">Sumar productos</Button>
          <Button href="/checkout">Elegir envío</Button>
        </div>
      )}
    </section>
  );
}
