'use client';
/* eslint-disable @next/next/no-img-element -- miniaturas del CDN y el avatar del bicho, ya optimizados */
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from '@/components/ui/Link';
import { formatPrice } from '@/domain/money';
import {
  ASSISTANT_MAX_LENGTH,
  errorMessage,
  loadConversation,
  saveConversation,
  toBotMessage,
  userMessage,
} from '@/domain/assistant';
import { getServices } from '@/services/container';

/**
 * Chat del asistente. Se carga recién la primera vez que se abre (import
 * dinámico desde BotLauncher): no pesa en la carga de la tienda.
 * Respuestas cortas: texto de una línea + tarjetas + botones + atajos.
 */
export default function AssistantChat({ onClose }) {
  // Solo en el navegador (se carga sin SSR): la conversación de esta pestaña, si ya había hablado.
  const [messages, setMessages] = useState(loadConversation);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const pathname = usePathname();
  const openedAt = useRef(pathname);

  useEffect(() => {
    saveConversation(messages);
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, pending]);

  // Foco al abrir (en celular no: abriría el teclado tapando las respuestas).
  useEffect(() => {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) inputRef.current?.focus();
    return () => abortRef.current?.abort();
  }, []);

  // Se cierra con Escape y al navegar a otra página (por ej. al tocar un producto en el celular).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    if (pathname !== openedAt.current && window.matchMedia('(max-width: 749px)').matches) onClose();
  }, [pathname, onClose]);

  const send = useCallback(
    async (value) => {
      const message = userMessage(value);
      if (!message.text || pending) return;
      setDraft('');
      setMessages((prev) => [...prev, message]);
      setPending(true);
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const reply = await getServices().assistant.ask(message.text, { signal: controller.signal });
        setMessages((prev) => [...prev, toBotMessage(reply)]);
      } catch (error) {
        if (error?.name === 'AbortError') return;
        setMessages((prev) => [...prev, errorMessage(error)]);
      } finally {
        if (abortRef.current === controller) setPending(false);
      }
    },
    [pending],
  );

  const onSubmit = (e) => {
    e.preventDefault();
    send(draft);
  };

  const last = messages[messages.length - 1];

  return (
    <section className="assistant" role="dialog" aria-modal="false" aria-label="Asistente de PokeShop">
      <header className="assistant__head">
        <img className="assistant__avatar" src="/bot/bicho-neutral.webp" alt="" width={224} height={182} />
        <div className="assistant__title">
          <strong>Asistente PokeShop</strong>
          <span>Encontrá tu carta o producto</span>
        </div>
        <button type="button" className="assistant__close" onClick={onClose} aria-label="Cerrar el asistente">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="assistant__log" ref={listRef} role="log" aria-live="polite">
        {messages.map((m, i) => (
          <Message key={i} message={m} />
        ))}
        {pending && (
          <div className="assistant__msg is-bot">
            <span className="assistant__typing" aria-label="Buscando">
              <i />
              <i />
              <i />
            </span>
          </div>
        )}
        {!pending && last?.role === 'bot' && last.chips?.length > 0 && (
          <div className="assistant__chips">
            {last.chips.map((chip) => (
              <button key={chip} type="button" onClick={() => send(chip)}>
                {chip}
              </button>
            ))}
          </div>
        )}
      </div>

      <form className="assistant__form" onSubmit={onSubmit}>
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={ASSISTANT_MAX_LENGTH}
          placeholder="Ej: charizard, etb 151, slabs psa…"
          aria-label="Escribí qué buscás"
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" disabled={!draft.trim() || pending} aria-label="Enviar">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 12l16-8-6 16-2.5-6.5L4 12z" fill="currentColor" />
          </svg>
        </button>
      </form>
    </section>
  );
}

function Message({ message }) {
  if (message.role === 'user') {
    return (
      <div className="assistant__msg is-user">
        <p>{message.text}</p>
      </div>
    );
  }
  return (
    <div className={`assistant__msg is-bot${message.error ? ' is-error' : ''}`}>
      <p>{message.text}</p>
      {message.products?.length > 0 && (
        <ul className="assistant__products" aria-label={message.related ? 'Sugerencias' : 'Productos'}>
          {message.products.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className="assistant__product">
                {p.image ? <img src={p.image} alt="" loading="lazy" width={48} height={48} /> : <span className="assistant__noimg" />}
                <span className="assistant__pinfo">
                  <span className="assistant__pname">{p.name}</span>
                  <span className="assistant__pmeta">
                    {p.badge && <em>{p.badge}</em>}
                    <b>{formatPrice(p.price)}</b>
                    {p.discount > 0 && <small>-{p.discount}%</small>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {message.actions?.length > 0 && (
        <div className="assistant__actions">
          {message.actions.map((a) =>
            a.kind === 'whatsapp' ? (
              <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer" className="is-wa">
                {a.label}
              </a>
            ) : (
              <Link key={a.url} href={a.url}>
                {a.label}
              </Link>
            ),
          )}
        </div>
      )}
    </div>
  );
}
