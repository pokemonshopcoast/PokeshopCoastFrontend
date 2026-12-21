import { MAIN_MENU } from '@/config/navigation';
import { loadMenuImages } from '@/components/header/menuData';

const TTL_MS = 10 * 60 * 1000;

/**
 * Fotos del megamenú y "más buscados": iguales en todas las páginas. Se arman una vez
 * cada 10 min por instancia y no en cada página: leer y procesar esas listas gastaba
 * CPU de Vercel en cada visita. Pedidos simultáneos comparten la misma carga.
 * Si algo vino incompleto (el backend no respondió) no se guarda: se reintenta.
 */
export function createHeaderLoader({ now = Date.now, ttl = TTL_MS } = {}) {
  let saved = null;
  let savedAt = 0;
  let loading = null;

  return function loadHeaderData(catalog) {
    if (saved && now() - savedAt < ttl) return Promise.resolve(saved);
    loading ??= Promise.all([catalog.getFeatured(), loadMenuImages(MAIN_MENU, catalog.listMenuProducts)])
      .then(([featured, menu]) => {
        // El buscador muestra 4: el resto no viaja en el HTML de cada página.
        const data = { popular: featured.slice(0, 4), menu };
        const complete = featured.length > 0 && menu.every((item) => !item.blocks || item.blocks.every((block) => block.image));
        if (complete) {
          saved = data;
          savedAt = now();
        }
        return data;
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  };
}

export const loadHeaderData = createHeaderLoader();
