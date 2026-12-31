'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { CONTACT } from '@/config/site';
import { useClearance } from '@/hooks/useClearance';
import { useHydrated } from '@/hooks/useHydrated';
import WhatsappIcon from './WhatsappIcon';
import { InstagramIcon, TiktokIcon } from './SocialIcons';

const NETWORKS = [
  // Instagram primero y destacado (círculo negro): es la red principal.
  { label: `Instagram ${CONTACT.instagramHandle}`, href: CONTACT.instagram, Icon: InstagramIcon, featured: true },
  { label: `TikTok ${CONTACT.tiktokHandle}`, href: CONTACT.tiktok, Icon: TiktokIcon },
  { label: `WhatsApp ${CONTACT.whatsappDisplay}`, href: CONTACT.whatsappUrl, Icon: WhatsappIcon },
];

/** Cuánto espera antes de entrar (ms). */
const SHOW_DELAY_MS = 5000;
/** Duración de la salida al cerrar (ms), igual que la transición del CSS. */
const HIDE_MS = 900;
/** Si se cerró, no vuelve a aparecer en esta sesión del navegador. */
const DISMISS_KEY = 'social-rail-dismissed';

const wasDismissed = () => {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
};

const rememberDismiss = () => {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // Sin storage (modo privado, bloqueado): solo se cierra en esta página.
  }
};

/**
 * Redes fijas al borde izquierdo, en un panel glass que se puede cerrar.
 * Entra a los pocos segundos en dos tiempos, como los textos de los heros:
 * primero se desliza el panel y después cada elemento hace fade-up
 * escalonado (--i = orden en la cascada).
 * Igual en mobile y PC: "Seguinos" en vertical + Instagram (destacado),
 * TikTok y WhatsApp.
 * Si va a tapar el pie o un botón se corre al borde y vuelve cuando hay lugar
 * (hooks/useClearance.js). En el pie las redes están en la columna «Seguinos».
 */
export default function SocialRail() {
  const [state, setState] = useState('hidden'); // hidden | visible | closed
  // En "Mi cuenta" el panel ocupa todo el ancho del celular: el riel taparía los datos.
  const inAccount = usePathname()?.startsWith('/cuenta');

  useEffect(() => {
    if (wasDismissed()) return undefined;
    const timer = setTimeout(() => setState('visible'), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const ref = useRef(null);
  const clear = useClearance(ref, state === 'visible');

  const hydrated = useHydrated();
  const [removed, setRemoved] = useState(false);
  const close = () => {
    rememberDismiss();
    setState('closed');
    setTimeout(() => setRemoved(true), HIDE_MS);
  };

  // Entra a los 5 s: no hace falta en el HTML guardado de cada página.
  if (removed || !hydrated) return null;
  const visible = state === 'visible' && clear;
  const dodging = state === 'visible' && !clear;

  return (
    <aside ref={ref} className={`social-rail ${visible ? 'is-visible' : ''} ${dodging ? 'is-dodging' : ''} ${inAccount ? 'max-lg:hidden' : ''}`} aria-label="Seguinos en redes" aria-hidden={!visible}>
      <button type="button" onClick={close} className="social-rail__close social-rail__item" style={{ '--i': 0 }} aria-label="Cerrar redes" tabIndex={visible ? 0 : -1}>
        <X size={13} strokeWidth={2.4} />
      </button>

      <span className="social-rail__label social-rail__item" style={{ '--i': 1 }} aria-hidden="true">Seguinos</span>
      <ul className="social-rail__list">
        {NETWORKS.map(({ label, href, Icon, featured }, index) => (
          <li key={href} className="social-rail__item" style={{ '--i': index + 2 }}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className={`social-rail__link ${featured ? 'social-rail__link--featured' : ''}`}
              tabIndex={visible ? 0 : -1}
            >
              <Icon size={featured ? 16 : 18} />
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
