'use client';
import { useEffect, useState } from 'react';
import WhatsappIcon from '@/components/layout/WhatsappIcon';
import { whatsappUrl } from '@/config/whatsapp';
import { waitText } from '@/domain/assistant';

/** Se acabó el cupo de la IA: cuánto falta, qué sigue andando y WhatsApp. */
export default function PauseNotice({ pause }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [pause]);

  return (
    <div className="assistant__pause">
      <p>
        {pause.reason === 'day' ? (
          <><strong>Por hoy no quedan respuestas con IA.</strong> Vuelven mañana.</>
        ) : (
          <><strong>Usaste tus respuestas con IA por ahora.</strong> Vuelven en {waitText(pause.until, now)}.</>
        )}{' '}
        Mientras, podés seguir buscando productos y consultando envíos y pagos.
      </p>
      <a href={whatsappUrl('¡Hola! Tengo una consulta.')} target="_blank" rel="noopener noreferrer" aria-label="Seguir por WhatsApp">
        <WhatsappIcon size={18} />
      </a>
    </div>
  );
}
