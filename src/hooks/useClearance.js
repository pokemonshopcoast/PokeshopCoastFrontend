import { useEffect, useState } from 'react';

// Los links con forma de botón o de título llevan tracking (ver ui/Button.jsx); los de texto y las cards, no.
const CONTROLS = 'button, input, select, textarea, [role="button"], a[class*="tracking-"]';
/** Cuánto tiene que seguir libre el lugar para volver (ms): sin esto entraría y saldría al scrollear. */
const RETURN_MS = 700;

const overlaps = (a, b) => b.width > 0 && b.height > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const isShown = (el) => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true;

/** Dónde queda el panel cuando está a la vista (mientras está corrido, su transform lo saca de la pantalla). */
function restingRect(el) {
  const top = el.offsetTop - el.offsetHeight / 2;
  return { left: 0, right: el.offsetWidth, top, bottom: top + el.offsetHeight };
}

/** ¿Taparía el contenido del pie (de arriba a abajo, sin huecos) o algún botón o campo? */
export function coversContent(el) {
  const rect = restingRect(el);
  const footer = document.querySelector('footer .container-site');
  if (footer) {
    const { top } = document.querySelector('footer').getBoundingClientRect();
    const contentLeft = footer.getBoundingClientRect().left + (Number.parseFloat(getComputedStyle(footer).paddingLeft) || 0);
    if (rect.bottom > top && rect.right > contentLeft) return true;
  }
  return [...document.querySelectorAll(CONTROLS)].some(
    (control) => !el.contains(control) && overlaps(rect, control.getBoundingClientRect()) && isShown(control)
  );
}

/** true cuando el elemento fijo `ref` puede mostrarse sin tapar el pie ni botones. */
export function useClearance(ref, active) {
  const [clear, setClear] = useState(false);

  useEffect(() => {
    if (!active) return undefined;
    let frame = 0;
    let timer = 0;
    const check = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      // Con el teclado parado adentro no se corre: se perdería el foco.
      if (!el.querySelector(':focus-visible') && coversContent(el)) {
        clearTimeout(timer);
        timer = 0;
        setClear(false);
      } else if (!timer) {
        timer = setTimeout(() => {
          if (coversContent(el)) timer = 0;
          else setClear(true);
        }, RETURN_MS);
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // La página también cambia sin scroll: llegan resultados, se abre un menú o un desplegable, cambia la ruta.
    document.addEventListener('transitionend', schedule, true);
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('transitionend', schedule, true);
      changes.disconnect();
    };
  }, [ref, active]);

  return clear;
}
