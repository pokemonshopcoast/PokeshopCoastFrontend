'use client';
import { useEffect, useState } from 'react';
import { AlertCircle, Archive } from 'lucide-react';
import { getServices } from '@/services/container';
import { useAsync } from '@/hooks/useAsync';
import { useCartStore } from '@/store/cartStore';
import { formatPrice } from '@/domain/money';
import { countCards, summarizeVault } from '@/domain/vault';
import { whatsappLink } from '@/config/site';
import Button from '@/components/ui/Button';
import { Collapsible, EmptyState, SkeletonRows } from '@/components/account/ui';
import { SelectableCard, SentCard } from './VaultCard';
import UnpaidLots from './UnpaidLots';
import PayClaims from './PayClaims';

/** Mi vault: lo que falta pagar, lo que ya puede mandar y lo que ya salió. */
export default function VaultSection() {
  const { data: vault, loading, error, reload, setData } = useAsync(() => getServices().vault.get(), []);
  const [paying, setPaying] = useState(false);
  const selection = useCartStore((s) => s.vault);
  const setVault = useCartStore((s) => s.setVault);
  const toggleVault = useCartStore((s) => s.toggleVault);
  const keepVault = useCartStore((s) => s.keepVault);

  // Lo elegido vive en el carrito: si algo ya salió en otro pedido, se saca.
  useEffect(() => {
    if (vault) keepVault(summarizeVault(vault.lots).available.map((card) => card.id));
  }, [vault, keepVault]);

  if (loading && !vault) return <SkeletonRows rows={3} label="Cargando tu vault" />;
  if (error && !vault) {
    return <EmptyState icon={AlertCircle} title="No pudimos abrir tu vault" action={<Button onClick={reload} variant="outline">Reintentar</Button>}>{error.message}</EmptyState>;
  }

  const { total, unpaid, owed, available, sent } = summarizeVault(vault.lots);
  const payable = unpaid.filter((lot) => lot.status !== 'review');
  const allSelected = available.length > 0 && selection.length === available.length;

  return (
    <div className="space-y-7 md:space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-heading text-[28px] font-bold leading-none md:text-[52px]">Mi vault</h1>
        {total > 0 && <p className="text-[14px] text-uns-muted">{countCards(total)}</p>}
      </header>

      {total === 0 && (
        <EmptyState
          icon={Archive}
          title="Todavía no tenés cartas"
          action={<Button href={whatsappLink('Hola! Claimeé cartas por WhatsApp y quiero verlas en mi vault.')} target="_blank" rel="noopener noreferrer">Escribinos por WhatsApp</Button>}
        >
          Acá guardamos las cartas que claimeás por WhatsApp hasta que quieras recibirlas. ¿Ya claimeaste? Escribinos y las sumamos a tu cuenta.
        </EmptyState>
      )}

      {unpaid.length > 0 && (
        <section aria-labelledby="vault-unpaid">
          <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
            <h2 id="vault-unpaid" className="font-heading text-[20px] font-bold leading-none md:text-[26px]">Por pagar</h2>
            {payable.length > 0 && <Button variant="accent" onClick={() => setPaying(true)}>Pagar {formatPrice(owed)}</Button>}
          </div>
          <UnpaidLots lots={unpaid} />
        </section>
      )}

      {available.length > 0 && (
        <section aria-labelledby="vault-available">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 id="vault-available" className="font-heading text-[20px] font-bold leading-none md:text-[26px]">Listas para mandar</h2>
            <button type="button" onClick={() => setVault(allSelected ? [] : available)} className="min-h-[44px] text-[13px] font-bold underline underline-offset-4 hover:text-coast-red-dark">
              {allSelected ? 'Quitar todas' : 'Elegir todas'}
            </button>
          </div>
          <p className="mb-4 text-[14px] text-uns-muted">Elegí las que querés recibir. Podés sumar productos de la tienda y pagás un solo envío.</p>
          <div className="vault-grid stagger">
            {available.map((card) => <SelectableCard key={card.id} card={card} selected={selection.some((c) => c.id === card.id)} onToggle={toggleVault} />)}
          </div>
          {selection.length > 0 && (
            <div className="vault-bar" role="status">
              <p className="w-full text-[14px] font-bold sm:w-auto sm:flex-1">{countCards(selection.length)} para mandar</p>
              <Button href="/tienda" variant="outline" className="flex-1 whitespace-nowrap !px-3 sm:flex-none sm:!px-5">Sumar productos</Button>
              <Button href="/checkout" className="flex-1 whitespace-nowrap !px-3 sm:flex-none sm:!px-5">Elegir envío</Button>
            </div>
          )}
        </section>
      )}

      {sent.length > 0 && (
        <Collapsible title="Ya salieron" meta={`(${sent.length})`} defaultOpen={available.length === 0}>
          <div className="vault-grid">{sent.map((card) => <SentCard key={card.id} card={card} />)}</div>
        </Collapsible>
      )}

      {paying && <PayClaims lots={payable} onClose={() => setPaying(false)} onSent={(next) => { setData(next); setPaying(false); }} />}
    </div>
  );
}
