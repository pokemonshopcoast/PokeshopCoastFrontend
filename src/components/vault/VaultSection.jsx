'use client';
import { useEffect, useState } from 'react';
import { AlertCircle, Archive } from 'lucide-react';
import { getServices } from '@/services/container';
import { useAsync } from '@/hooks/useAsync';
import { useCartStore } from '@/store/cartStore';
import { countCards, summarizeVault } from '@/domain/vault';
import { whatsappLink } from '@/config/site';
import Button from '@/components/ui/Button';
import Link from '@/components/ui/Link';
import { Collapsible, EmptyState, SkeletonRows } from '@/components/account/ui';
import { SentCard } from './VaultCard';
import UnpaidClaims from './UnpaidClaims';
import ReadyClaims from './ReadyClaims';
import PayClaims from './PayClaims';

const help = whatsappLink('Hola! Tengo una duda con las cartas de mi vault.');

/** Mi vault: lo que falta pagar, lo que ya puede mandar y lo que ya salió. */
export default function VaultSection() {
  const { data: vault, loading, error, reload, setData } = useAsync(() => getServices().vault.get(), []);
  const [paying, setPaying] = useState(null); // los claims que eligió pagar
  const keepVault = useCartStore((s) => s.keepVault);

  // Lo elegido vive en el carrito: si algo ya salió en otro pedido, se saca.
  useEffect(() => {
    if (vault) keepVault(summarizeVault(vault.lots).available.map((card) => card.id));
  }, [vault, keepVault]);

  if (loading && !vault) return <SkeletonRows rows={3} label="Cargando tu vault" />;
  if (error && !vault) {
    return <EmptyState icon={AlertCircle} title="No pudimos abrir tu vault" action={<Button onClick={reload} variant="outline">Reintentar</Button>}>{error.message}</EmptyState>;
  }

  const { total, unpaid, available, sent } = summarizeVault(vault.lots);
  const handles = vault.handles || [];

  return (
    <div className="vault-page space-y-8 md:space-y-10">
      <header>
        <h1 className="font-heading text-[28px] font-bold leading-none md:text-[52px]">Mi vault</h1>
        {total > 0 && (
          <p className="mt-2 text-[14px] text-uns-muted md:mt-3">
            {countCards(total)}{handles.length > 0 && <> · Claimeás como <strong className="text-coast-ink">{handles.join(' y ')}</strong></>}
          </p>
        )}
      </header>

      {total === 0 && (
        <EmptyState
          icon={Archive}
          title="Todavía no tenés cartas"
          action={(
            <div className="flex flex-wrap justify-center gap-2">
              <Button href="/cuenta/perfil">Cargar mi celu</Button>
              <Button href={whatsappLink('Hola! Claimeé cartas por WhatsApp y quiero verlas en mi vault.')} variant="outline" target="_blank" rel="noopener noreferrer">Escribinos por WhatsApp</Button>
            </div>
          )}
        >
          Acá guardamos las cartas que claimeás por WhatsApp. Si ya claimeaste, cargá en tu perfil el celu que usás en el grupo y te las sumamos.
        </EmptyState>
      )}

      {unpaid.length > 0 && <UnpaidClaims lots={unpaid} onPay={setPaying} />}
      {available.length > 0 && <ReadyClaims lots={vault.lots} />}
      {sent.length > 0 && (
        <Collapsible title="Ya salieron" meta={`(${sent.length})`} defaultOpen={available.length === 0}>
          <div className="vault-grid">{sent.map((card) => <SentCard key={card.id} card={card} />)}</div>
        </Collapsible>
      )}
      {total > 0 && (
        <p className="text-[13px] text-uns-muted">¿Falta alguna carta? <Link href={help} target="_blank" rel="noopener noreferrer" className="font-semibold text-coast-ink underline underline-offset-4">Escribinos por WhatsApp</Link></p>
      )}

      {paying && <PayClaims lots={unpaid.filter((lot) => lot.status !== 'review')} initial={paying} onClose={() => setPaying(null)} onSent={setData} />}
    </div>
  );
}
