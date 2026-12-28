import Thumb from '@/components/ui/Thumb';
import { countCards } from '@/domain/vault';

function Figure({ value, label }) {
  return (
    <div>
      <dt className="text-[12px] text-white/70 md:text-[13px]">{label}</dt>
      <dd className="font-heading text-[24px] font-bold leading-none tabular-nums md:text-[34px]">{value}</dd>
    </div>
  );
}

/** Portada del vault: la colección en abanico y en qué está cada carta. */
export default function VaultHero({ total, available, unpaid, sent }) {
  const pending = unpaid.flatMap((lot) => lot.cards);
  const fan = [...available, ...pending, ...sent].filter((card) => card.image_url).slice(0, 5);
  return (
    <header className="vault-hero">
      <div className="min-w-0">
        <h1 className="font-heading text-[32px] font-bold leading-none md:text-[52px]">Mi vault</h1>
        <p className="mt-2 text-[14px] text-white/75">{countCards(total)}</p>
        <dl className="mt-5 flex flex-wrap gap-x-7 gap-y-3 md:mt-7 md:gap-x-10">
          {available.length > 0 && <Figure value={available.length} label="Para enviar" />}
          {pending.length > 0 && <Figure value={pending.length} label="Sin confirmar el pago" />}
          {sent.length > 0 && <Figure value={sent.length} label="En pedidos" />}
        </dl>
      </div>
      {fan.length > 0 && (
        <div className="vault-hero__fan" aria-hidden="true">
          {fan.map((card, index) => (
            <span key={card.id} style={{ '--turn': index - (fan.length - 1) / 2 }}><Thumb src={card.image_url} className="h-full w-full object-cover" /></span>
          ))}
        </div>
      )}
    </header>
  );
}
