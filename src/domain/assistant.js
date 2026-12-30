/**
 * Asistente de la tienda: modelo de la conversación (sin React).
 *
 * El backend responde { intent, text, products, related, actions, chips } y, si
 * hizo falta IA, cuánto cupo queda ({ available, remaining, retry_after, used }).
 * Acá se normaliza y se BLINDA: solo se aceptan links a la propia tienda
 * ("/tienda/...") o a WhatsApp; cualquier otra URL se descarta. La
 * conversación vive en sessionStorage (se borra al cerrar la pestaña).
 *
 * `private`: mensajes sobre quién es o sus claims (nombre, últimos 4 del celu, lo que
 * debe). Quedan solo en memoria: no se guardan ni se mandan con la charla, así que
 * tampoco llegan a la IA. Al cambiar de cuenta se borran (useAssistant).
 */
import { LOT_STATUS } from './vault';


export const ASSISTANT_MAX_LENGTH = 300;
const STORAGE_KEY = 'psc-assistant-v3';
const PAUSE_KEY = 'psc-assistant-pause';
const MAX_STORED = 30;
const MAX_ANSWER = 1200;
// Lo hablado antes, para que el backend arme el pedido completo (mismos topes que él).
const HISTORY_TURNS = 12;
const SEEN_PRODUCTS = 4;

export const GREETING = Object.freeze({
  id: 'hola',
  role: 'bot',
  text: '¡Hola! Te ayudo a buscar productos por nombre, set, idioma, estado o precio, y con tus dudas de envíos, pagos y devoluciones.',
  products: [],
  related: false,
  actions: [],
  chips: [],
});

/** Por dónde arrancar. Van con el saludo y desaparecen cuando empieza la charla. */
export const STARTERS = Object.freeze([
  { icon: 'search', label: 'Buscar una carta', reply: '¿Qué carta buscás? Escribí el nombre y, si querés, el set, el idioma, el estado o un precio máximo.' },
  { icon: 'layers', label: 'Buscar por set', ask: '¿Qué sets tienen?' },
  { icon: 'gift', label: 'Ver opciones para regalar', reply: '¿Cuánto querés gastar? ¿Preferís un sellado para abrir, una carta suelta o una certificada?' },
  { icon: 'truck', label: 'Envíos y pagos', ask: '¿Cómo son los envíos y los pagos?' },
  { icon: 'claims', label: 'Ver mis claims', ask: 'Ver mis claims' },
  { icon: 'vault', label: '¿Qué son los claims y el Vault?', ask: '¿Qué es el Vault?' },
]);

let lastId = 0;
export const nextId = () => `m${Date.now().toString(36)}-${(lastId += 1)}`;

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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Las claims de quien inició sesión, ya con el estado que se muestra (los mismos del vault). */
const toClaims = (list) =>
  (Array.isArray(list) ? list : [])
    .filter((c) => ISO_DATE.test(c?.date) && ISO_DATE.test(c?.due_on) && LOT_STATUS[c?.status])
    .slice(0, 5)
    .map((c) => ({
      date: c.date,
      due_on: c.due_on,
      status: c.status,
      total: Number(c.total) || 0,
      units: Number.isInteger(c.units) ? c.units : 0,
      rejected: c.rejected === true && c.status !== 'paid' && c.status !== 'review',
    }));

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
      over_budget: p?.over_budget === true,
    }))
    .filter((p) => p.name && p.href && p.href.startsWith('/'))
    .slice(0, 4);
  const actions = (Array.isArray(reply.actions) ? reply.actions : [])
    .map((a) => ({ label: text(a?.label, 40), url: safeHref(a?.url), kind: a?.kind === 'whatsapp' ? 'whatsapp' : 'link' }))
    .filter((a) => a.label && a.url)
    .slice(0, 3);
  const chips = (Array.isArray(reply.chips) ? reply.chips : []).map((c) => text(c, 40)).filter(Boolean).slice(0, 6);
  return { id: nextId(), role: 'bot', text: text(reply.text, MAX_ANSWER) || 'No pudimos responder eso. Probá escribirlo de otra forma.', products, related: Boolean(reply.related), actions, chips, claims: toClaims(reply.claims) };
}

export function userMessage(value) {
  return { id: nextId(), role: 'user', text: text(String(value ?? '').trim(), ASSISTANT_MAX_LENGTH) };
}

/** Mensaje del asistente escrito acá, sin pasar por el servidor. */
export const botMessage = (value) => toBotMessage({ text: value });

const ERRORS = {
  busy: 'Recibimos muchos mensajes seguidos. Esperá un minuto y volvé a escribir.',
  offline: 'Se cortó la conexión. Revisá tu internet y probá de nuevo.',
  slow: 'La respuesta tardó demasiado. Probá de nuevo.',
  unanswered: 'Esta consulta quedó sin responder. Probá de nuevo.',
  other: 'No pudimos responder tu consulta. Probá de nuevo.',
};

function errorKind(error) {
  if (error?.status === 429) return 'busy';
  if (error?.name === 'TimeoutError') return 'slow';
  if (error?.status === 0) return 'offline';
  return 'other';
}

/** `retry` es la pregunta que falló: se vuelve a mandar sin repetirla en la charla. */
export function errorMessage(error, retry = '') {
  const kind = typeof error === 'string' ? error : errorKind(error);
  return { ...botMessage(ERRORS[kind]), error: true, retry };
}

/** Lo dicho hasta ahora, para que la IA entienda "¿y cuál es más barata?". */
export function contextOf(messages) {
  const said = messages.filter((m) => m.id !== GREETING.id && !m.error && !m.private && m.text);
  const shown = said.findLast((m) => m.products?.length > 0);
  return {
    history: said.slice(-HISTORY_TURNS).map((m) => ({ role: m.role, text: m.text })),
    seen: (shown?.products || []).map((p) => /^\/tienda\/([\w-]+)$/.exec(p.href)?.[1]).filter(Boolean).slice(0, SEEN_PRODUCTS),
  };
}

/** Sin cupo de IA: hasta cuándo y por qué ('visitor' = esta persona · 'day' = todos). null si hay cupo. */
export function pauseFrom(ai, now = Date.now()) {
  if (!ai || !Number.isFinite(ai.retry_after) || ai.retry_after <= 0) return null;
  return { until: now + ai.retry_after * 1000, reason: ai.reason === 'day' ? 'day' : 'visitor' };
}

/** "un ratito" · "12 minutos" · "1 hora y 5 minutos" */
export function waitText(until, now = Date.now()) {
  const minutes = Math.ceil((until - now) / 60000);
  if (minutes <= 1) return 'un minuto';
  if (minutes < 60) return `${minutes} minutos`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} ${hours === 1 ? 'hora' : 'horas'}${rest ? ` y ${rest} ${rest === 1 ? 'minuto' : 'minutos'}` : ''}`;
}

export function loadPause(storage = globalThis.sessionStorage, now = Date.now()) {
  try {
    const pause = JSON.parse(storage?.getItem(PAUSE_KEY) || 'null');
    return pause?.until > now ? { until: pause.until, reason: pause.reason === 'day' ? 'day' : 'visitor' } : null;
  } catch {
    return null;
  }
}

export function savePause(pause, storage = globalThis.sessionStorage) {
  try {
    if (pause) storage?.setItem(PAUSE_KEY, JSON.stringify(pause));
    else storage?.removeItem(PAUSE_KEY);
  } catch {
    // Sin storage: queda en memoria.
  }
}

/**
 * Texto de la respuesta → bloques ({ type: 'p' | 'li', parts: [{ text, bold }] }).
 * Es texto plano a propósito: nada de lo que escribe la IA se interpreta como HTML ni como link.
 */
export function parseAnswer(value) {
  return String(value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const item = /^(?:[-•*]|\d{1,2}[.)])\s+(.*)$/.exec(line);
      const parts = (item ? item[1] : line)
        .split(/(\*\*[^*]+\*\*)/)
        .filter(Boolean)
        .map((part) => (/^\*\*[^*]+\*\*$/.test(part) ? { text: part.slice(2, -2), bold: true } : { text: part.replaceAll('**', ''), bold: false }));
      return { type: item ? 'li' : 'p', parts };
    });
}

/** En qué quedó «¿tengo claims?»: lo que ya dijo mientras falta algo. null = no se le está pidiendo nada. */
export function claimsStep(step) {
  if (!step || typeof step !== 'object') return null;
  return { name: text(step.name, 60), number: /^\d{4}$/.test(step.number) ? step.number : '' };
}

export function loadConversation(storage = globalThis.sessionStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved) || !saved.length) return [GREETING];
    // Lo guardado también pasa por el filtro: sessionStorage se puede editar a mano.
    const messages = saved.slice(-MAX_STORED).map((m) => (m?.role === 'user' ? userMessage(m.text) : toBotMessage(m)));
    // Recargó la página antes de que llegara la respuesta.
    const last = messages.at(-1);
    return last.role === 'user' ? [...messages, errorMessage('unanswered', last.text)] : messages;
  } catch {
    return [GREETING];
  }
}

export function saveConversation(messages, storage = globalThis.sessionStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(messages.filter((m) => !m.error && !m.live && !m.private).slice(-MAX_STORED)));
  } catch {
    // Modo privado o sin espacio: la conversación sigue en memoria.
  }
}
