'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getServices } from '@/services/container';
import { isAlwaysOpen } from '@/config/alwaysOpen';
import MaintenancePage from './MaintenancePage';

const CHECK_EVERY_MS = 20_000;

/**
 * «Sitio activo» del admin, al instante. Las páginas están guardadas: al abrir, al
 * navegar y al volver a la pestaña se le pregunta al backend. Si la tienda se cerró, el
 * mantenimiento tapa todo; si reabrió, se destapa, aunque la copia diga otra cosa.
 * Falla abierto: si el backend no responde, la tienda sigue.
 *
 * `initial`: lo que decía el admin cuando se guardó la página (null = abierta). Con la
 * tienda cerrada, tapa desde el primer momento.
 */
export default function SiteGate({ initial = null }) {
  const pathname = usePathname();
  const [closed, setClosed] = useState(initial);

  useEffect(() => {
    let active = true;
    let last = 0;
    const check = async () => {
      if (document.visibilityState === 'hidden' || Date.now() - last < CHECK_EVERY_MS) return;
      last = Date.now();
      const config = await getServices().engagement.getSiteConfig();
      if (active) setClosed(config?.is_active === false ? config : null);
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', check);
    };
  }, [pathname]);

  const covered = Boolean(closed) && !isAlwaysOpen(pathname);
  useEffect(() => {
    if (!covered) return undefined;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [covered]);

  if (!covered) return null;
  return (
    <div className="fixed inset-0 z-[99999] overflow-y-auto bg-black">
      <MaintenancePage title={closed.maintenance_title} message={closed.maintenance_message} />
    </div>
  );
}
