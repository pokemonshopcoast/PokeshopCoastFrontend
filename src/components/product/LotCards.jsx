'use client';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Sprite from '@/components/ui/Sprite';

const normalize = (text) => (text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Lote / master set: todas las cartas que trae, cada una con su estado,
 * idioma y detalle. Con muchas cartas aparece un buscador y un resumen por
 * estado (cuántas NM, LP…), para ver de un vistazo cómo viene el lote.
 */
export default function LotCards({ cards = [] }) {
  const [query, setQuery] = useState('');
  const term = normalize(query.trim());
  const visible = useMemo(
    () => (term ? cards.filter((c) => normalize(`${c.name} ${c.number} ${c.rarity}`).includes(term)) : cards),
    [cards, term]
  );
  const total = cards.reduce((sum, c) => sum + c.quantity, 0);
  const byCondition = useMemo(() => {
    const counts = new Map();
    for (const card of cards) {
      if (!card.condition) continue;
      const key = card.condition.abbr;
      const prev = counts.get(key) || { condition: card.condition, count: 0 };
      counts.set(key, { ...prev, count: prev.count + card.quantity });
    }
    return [...counts.values()];
  }, [cards]);

  if (!cards.length) return null;

  return (
    <section className="container-site pb-10" aria-labelledby="lot-cards-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="lot-cards-title" className="section-heading">Cartas del lote</h2>
          <p className="mt-1 text-[13px] text-uns-muted">
            {total} {total === 1 ? 'carta' : 'cartas'} · cada una con su estado revisado a mano
          </p>
        </div>
        {byCondition.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Cartas por estado">
            {byCondition.map(({ condition, count }) => (
              <li key={condition.abbr} className={`px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] ${condition.tone}`} title={condition.label}>
                {condition.abbr} · {count}
              </li>
            ))}
          </ul>
        )}
      </div>

      {cards.length > 12 && (
        <label className="mb-3 flex max-w-sm items-center gap-2 border border-uns-border px-3 focus-within:border-black">
          <Search size={14} className="shrink-0 text-uns-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar una carta del lote"
            aria-label="Buscar una carta del lote"
            className="w-full bg-transparent py-2.5 text-[13px] outline-none"
          />
        </label>
      )}

      <div className="max-h-[560px] overflow-auto border border-uns-hairline">
        <table className="w-full min-w-[560px] border-collapse text-[13px]">
          <thead className="sticky top-0 z-10 bg-uns-stage text-left text-[10.5px] font-bold uppercase tracking-[0.08em] text-uns-muted">
            <tr>
              <th className="w-12 px-3 py-2.5" aria-label="Imagen" />
              <th className="px-3 py-2.5">Carta</th>
              <th className="px-3 py-2.5">Estado</th>
              <th className="px-3 py-2.5">Idioma</th>
              <th className="px-3 py-2.5 text-right">Cant.</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((card, index) => (
              <tr key={`${card.number}-${card.name}-${index}`} className="border-t border-uns-hairline align-middle">
                <td className="px-3 py-2">
                  {card.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- miniaturas chicas del catálogo, lazy
                    <img src={card.imageUrl} alt="" loading="lazy" width={32} height={45} className="h-[45px] w-8 object-contain" />
                  ) : null}
                </td>
                <td className="px-3 py-2">
                  <span className="block font-semibold">{card.name} {card.number && <span className="font-normal text-uns-muted">{card.number}</span>}</span>
                  <span className="block text-[11.5px] text-uns-muted">
                    {[card.rarity, card.finish, card.notes].filter(Boolean).join(' · ')}
                  </span>
                </td>
                <td className="px-3 py-2">
                  {card.condition ? (
                    <span className={`inline-block px-2 py-0.5 text-[11px] font-bold ${card.condition.tone}`} title={card.condition.description || card.condition.label}>
                      {card.condition.abbr}
                    </span>
                  ) : (
                    <span className="text-uns-muted">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {card.language ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Sprite name={card.language.flag} className="h-4 w-4 rounded-full" style={{ backgroundPosition: card.language.focus }} />
                      {card.language.label}
                    </span>
                  ) : (
                    <span className="text-uns-muted">—</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{card.quantity}</td>
              </tr>
            ))}
            {!visible.length && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-uns-muted">No hay cartas con ese nombre en el lote.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
