'use client';
import Sprite from '@/components/ui/Sprite';
import { BRAND_MARQUEE_ITEMS } from '@/config/home';

/** Destello de 4 puntas que separa cada frase (propio, sin marcas de terceros). */
function Spark() {
  return (
    <svg className="marquee__spark" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M8 0c.5 4.6 2.9 7 7.5 8-4.6 1-7 3.4-7.5 8-.5-4.6-2.9-7-7.5-8C5.1 7 7.5 4.6 8 0Z" fill="currentColor" />
    </svg>
  );
}

/** Una vuelta completa: logo + marca y después cada frase, separadas por el destello. */
function Group({ hidden = false }) {
  return (
    <ul className="marquee__group" aria-hidden={hidden || undefined}>
      <li className="marquee__item marquee__brand">
        <Sprite name="logo" className="marquee__logo" />
        <span className="marquee__wordmark">
          <span className="marquee__name">PokeShop</span>
          <span className="marquee__name-sub">Coast</span>
        </span>
      </li>
      {BRAND_MARQUEE_ITEMS.map((text) => (
        <li key={text} className="marquee__item">
          <Spark />
          <span>{text}</span>
        </li>
      ))}
      <li className="marquee__item" aria-hidden="true">
        <Spark />
      </li>
    </ul>
  );
}

/**
 * Franja de marca debajo del hero (como la de CardLab): logo y frases que
 * pasan en loop. Solo CSS (transform en el compositor), sin imágenes pesadas.
 * Es del navegador para que sus cuatro copias viajen una sola vez en la portada. El contenido se repite para que la vuelta no tenga corte; las
 * copias van ocultas para lectores de pantalla. Se frena con el mouse encima
 * y queda quieta con "reducir movimiento".
 */
export default function BrandMarquee() {
  return (
    <section className="marquee" aria-label="PokeShop Coast">
      <div className="marquee__track">
        <Group />
        <Group hidden />
        <Group hidden />
        <Group hidden />
      </div>
    </section>
  );
}
