import { env } from './env';
import { WHATSAPP_DISPLAY, whatsappUrl } from './whatsapp';

export const SITE = Object.freeze({
  name: 'PokeShop Coast',
  shortName: 'PokeShop',
  tagline: 'Cartas Pokémon TCG con onda de costa',
  description:
    'Tienda de cartas Pokémon TCG en Argentina: singles, slabs certificados, sellados y accesorios. Envíos a todo el país y pago con Mercado Pago.',
  url: env.siteUrl,
  locale: 'es_AR',
});

/** Año del copyright: 2027 y después el que corra en Argentina. Es el único lugar donde se define. */
export const copyrightYear = (now = new Date()) =>
  Math.max(2027, Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric' }).format(now)));

export const CONTACT = Object.freeze({
  email: env.contactEmail,
  whatsappPhone: env.whatsappPhone,
  whatsappDisplay: WHATSAPP_DISPLAY,
  whatsappUrl: whatsappUrl(),
  instagram: 'https://www.instagram.com/pokeshopcoast/',
  instagramHandle: '@pokeshopcoast',
  tiktok: 'https://www.tiktok.com/@pokeshop.coast',
  tiktokHandle: '@pokeshop.coast',
  location: 'Santa Teresita, La Costa, Buenos Aires',
  locationShort: 'Santa Teresita, La Costa',
  hours: 'Lunes a sábados de 10 a 19 h',
});

/**
 * Retiro en persona: solo la ciudad. No se publica un lugar puntual (el punto
 * de encuentro se coordina por WhatsApp). Lo usan el checkout, la página de
 * envíos y la orden.
 */
export const PICKUP_POINT = Object.freeze({
  city: 'Santa Teresita',
  province: 'Buenos Aires',
});
export const PICKUP_ADDRESS = `${PICKUP_POINT.city}, ${PICKUP_POINT.province} — coordinamos lugar, día y horario por WhatsApp`;

export const NAV_LINKS = [
  { label: 'Tienda', href: '/tienda' },
  { label: 'Singles', href: '/tienda?category=singles' },
  { label: 'Slabs', href: '/tienda?category=slabs' },
  { label: 'Sellados', href: '/tienda?category=sellados' },
  { label: 'Envíos', href: '/envios' },
  { label: 'Contacto', href: '/contacto' },
];

export const TOP_BANNER_MESSAGE = 'Envíos a todo el país · Pagá con Mercado Pago en cuotas';

/** Link de WhatsApp con un mensaje puntual (ej. consulta por un pedido). */
export const whatsappLink = (message) => whatsappUrl(message);
