'use client';
/* eslint-disable @next/next/no-img-element -- poses del bicho: webp chicos, todos a la vez para cambiar sin parpadeo */
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';

/**
 * Botón flotante del asistente: el bicho (base en curva) va cambiando de pose
 * con corte seco y un mini salto (un fundido mostraba dos poses encimadas).
 * Compu: con el mouse encima saluda y ofrece ayuda (CSS).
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

const src = (pose) => `/bot/bicho-${pose}.webp`;

export default function BotLauncher() {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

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
      {open && <AssistantChat onClose={close} />}
      <div className={`bot-float${open ? ' is-chat' : ''}`}>
        <span className="bot-float__hola" aria-hidden="true">
          {HINT}
        </span>
        <button
          type="button"
          className="bot-float__btn"
          aria-label={open ? 'Cerrar el asistente' : 'Abrir el asistente de PokeShop'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {POSES.map((pose) => (
            <img
              key={pose}
              src={src(pose)}
              alt=""
              aria-hidden="true"
              width={224}
              height={182}
              decoding="async"
              className={`bot-float__pose${pose === current ? ' is-on' : ''}`}
            />
          ))}
          <img src={src('hola')} alt="" aria-hidden="true" width={224} height={182} className="bot-float__pose bot-float__wave" />
        </button>
      </div>
    </>
  );
}
