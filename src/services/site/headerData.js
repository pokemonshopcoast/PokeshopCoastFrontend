import { MAIN_MENU } from '@/config/navigation';
import { loadMenuImages } from '@/components/header/menuData';

const TTL_MS = 10 * 60 * 1000;

/**
 * Fotos del megamenú: iguales en todas las páginas. Se arman una vez cada 10 min por
 * instancia y no en cada página que se arma: leer y procesar esas listas gasta CPU. Pedidos simultáneos comparten la misma carga.
 * Si algo vino incompleto (el backend no respondió) no se guarda: se reintenta.
 */
export function createHeaderLoader({ now = Date.now, ttl = TTL_MS } = {}) {
  let saved = null;
  let savedAt = 0;
  let loading = null;

  return function loadHeaderData(catalog) {
    if (saved && now() - savedAt < ttl) return Promise.resolve(saved);
    loading ??= loadMenuImages(MAIN_MENU, catalog.listMenuProducts)
      .then((menu) => {
        const complete = menu.every((item) => !item.blocks || item.blocks.every((block) => block.image));
        if (complete) {
          saved = menu;
          savedAt = now();
        }
        return menu;
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  };
}

export const loadHeaderData = createHeaderLoader();
