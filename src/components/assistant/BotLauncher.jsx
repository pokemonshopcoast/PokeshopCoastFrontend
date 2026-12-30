'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useSession } from '@/components/auth/SessionProvider';
import Sprite from '@/components/ui/Sprite';

/**
 * Botón flotante del asistente: el bicho (base en curva) va cambiando de pose
 * con corte seco y un mini salto (un fundido mostraba dos poses encimadas).
 * Las poses salen de una sola imagen (sprites.css): un pedido en vez de cinco.
 * Compu: con el mouse encima saluda y ofrece ayuda (CSS).
 * Con el chat abierto el bicho está en el encabezado: acá queda una X, en el mismo lugar.
 * Clic o toque: abre/cierra el chat. El chat se descarga recién la primera vez
 * que se abre, así no pesa en la carga de la tienda.
 */
const AssistantChat = dynamic(() => import('./AssistantChat'), { ssr: false });

const HINT = '¿Necesitás ayuda?';
const POSES = ['neutral', 'guino', 'piensa', 'brazos'];
// [pose, milisegundos quieto]
const SEQUENCE = [
  ['neutral', 2600],
  ['guino', 500],
  ['neutral', 1700],
  ['piensa', 2000],
  ['neutral', 1400],
  ['brazos', 2400],
  ['neutral', 1200],
  ['guino', 500],
];

export default function BotLauncher() {
  const { user } = useSession();
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const buttonRef = useRef(null);
  const close = useCallback(() => {
    setOpen(false);
    // En el celular el botón vuelve a verse recién cuando se va el panel.
    setTimeout(() => buttonRef.current?.focus({ preventScroll: true }), 200);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let timer;
    const tick = (i) => {
      timer = setTimeout(() => {
        // Pestaña oculta: no gasta nada, retoma al volver.
        const next = document.hidden ? i : (i + 1) % SEQUENCE.length;
        setStep(next);
        tick(next);
      }, SEQUENCE[i][1]);
    };
    tick(0);
    return () => clearTimeout(timer);
  }, []);

  const current = SEQUENCE[step][0];

  return (
    <>
      {loaded && <AssistantChat open={open} onClose={close} userId={user?.id ?? null} />}
      <div className={`bot-float${open ? ' is-chat' : ''}`}>
        <span className="bot-float__hola" aria-hidden="true">
          {HINT}
        </span>
        <button
          ref={buttonRef}
          type="button"
          className="bot-float__btn"
          aria-label={open ? 'Cerrar el asistente' : 'Abrir el asistente de PokeShop'}
          aria-expanded={open}
          onClick={() => {
            setLoaded(true);
            setOpen((v) => !v);
          }}
        >
          <span className="bot-float__bicho">
            {POSES.map((pose) => (
              <Sprite key={pose} name="bicho" className={`sprite--bicho-${pose} bot-float__pose${pose === current ? ' is-on' : ''}`} />
            ))}
            <Sprite name="bicho" className="sprite--bicho-hola bot-float__pose bot-float__wave" />
          </span>
          <span className="bot-float__x">
            <X size={28} aria-hidden="true" />
          </span>
        </button>
      </div>
    </>
  );
}
