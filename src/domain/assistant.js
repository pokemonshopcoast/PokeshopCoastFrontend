/**
 * Asistente de la tienda: modelo de la conversación (sin React).
 *
 * El backend responde { intent, text, products, related, actions, chips }.
 * Acá se normaliza y se BLINDA: solo se aceptan links a la propia tienda
 * ("/tienda/...") o a WhatsApp; cualquier otra URL se descarta. La
 * conversación vive en sessionStorage (se borra al cerrar la pestaña).
 */

export const ASSISTANT_MAX_LENGTH = 200;
const STORAGE_KEY = 'psc-assistant-v2';
const MAX_STORED = 30;

export const GREETING = Object.freeze({
  role: 'bot',
  text: '¡Hola! ¿Qué carta o producto estás buscando?',
  products: [],
  related: false,
  actions: [],
  chips: ['Charizard', 'Sellados', 'Slabs PSA', 'Ofertas', 'Envíos', 'Medios de pago'],
});

/** Link interno ("/tienda/x", sin "//" ni protocolo) o WhatsApp. El resto: null. */
export function safeHref(url) {
  if (typeof url !== 'string') return null;
  if (url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && (parsed.hostname === 'wa.me' || parsed.hostname === 'api.whatsapp.com')) return parsed.href;
  } catch {
    // URL inválida
  }
  return null;
}

/** Imagen solo por https (o http en desarrollo local). */
function safeImage(url) {
  if (typeof url !== 'string' || !url) return '';
  if (url.startsWith('https://') || url.startsWith('/')) return url;
  if (url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1')) return url;
  return '';
}

const text = (value, max = 300) => (typeof value === 'string' ? value.slice(0, max) : '');

/** Respuesta del backend → mensaje del bot (descarta todo lo que no cumple). */
export function toBotMessage(reply = {}) {
  const products = (Array.isArray(reply.products) ? reply.products : [])
    .map((p) => ({
      name: text(p?.name, 120),
      href: safeHref(p?.href),
      price: Number.isFinite(p?.price) ? p.price : 0,
      image: safeImage(p?.image),
      badge: text(p?.badge, 20),
      discount: Number.isFinite(p?.discount) ? p.discount : 0,
    }))
    .filter((p) => p.name && p.href && p.href.startsWith('/'))
    .slice(0, 4);
  const actions = (Array.isArray(reply.actions) ? reply.actions : [])
    .map((a) => ({ label: text(a?.label, 40), url: safeHref(a?.url), kind: a?.kind === 'whatsapp' ? 'whatsapp' : 'link' }))
    .filter((a) => a.label && a.url)
    .slice(0, 2);
  const chips = (Array.isArray(reply.chips) ? reply.chips : []).map((c) => text(c, 30)).filter(Boolean).slice(0, 6);
  return { role: 'bot', text: text(reply.text) || 'No pudimos procesar tu consulta. Volvé a intentarlo en unos minutos.', products, related: Boolean(reply.related), actions, chips };
}

export function userMessage(value) {
  return { role: 'user', text: text(String(value ?? '').trim(), ASSISTANT_MAX_LENGTH) };
}

export function errorMessage(error) {
  const status = error?.status;
  return {
    role: 'bot',
    error: true,
    text: status === 429
      ? 'Recibimos muchas consultas seguidas. Esperá un minuto y volvé a intentarlo.'
      : 'No pudimos procesar tu consulta. Volvé a intentarlo en unos minutos.',
    products: [],
    related: false,
    actions: [],
    chips: [],
  };
}

export function loadConversation(storage = globalThis.sessionStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved) || !saved.length) return [GREETING];
    // Lo guardado también pasa por el filtro: sessionStorage se puede editar a mano.
    return saved.slice(-MAX_STORED).map((m) => (m?.role === 'user' ? userMessage(m.text) : toBotMessage(m)));
  } catch {
    return [GREETING];
  }
}

export function saveConversation(messages, storage = globalThis.sessionStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(messages.filter((m) => !m.error).slice(-MAX_STORED)));
  } catch {
    // Modo privado o sin espacio: la conversación sigue en memoria.
  }
}
