import Thumb from '@/components/ui/Thumb';

/** Las cartas de una claim: miniatura y nombre. Es solo una guía, las fotos buenas están en el grupo. */
export function CardGrid({ cards }) {
  return (
    <ul className="vault-grid">
      {cards.map((card) => (
        <li key={card.id} className="flex min-w-0 items-center gap-2.5">
          <Thumb src={card.image_url} className="h-[42px] w-[30px] shrink-0 rounded-[3px] bg-uns-stage object-contain" />
          <span className="min-w-0 break-words text-[13px] font-semibold leading-snug">{card.name}</span>
        </li>
      ))}
    </ul>
  );
}
