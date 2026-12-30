'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowDown, ArrowUp, ClipboardList, Gift, Layers, MessageSquarePlus, Search, Square, Truck, WalletCards, X } from 'lucide-react';
import Sprite from '@/components/ui/Sprite';
import { ASSISTANT_MAX_LENGTH, STARTERS } from '@/domain/assistant';
import AssistantMessage from './AssistantMessage';
import PauseNotice from './PauseNotice';
import { useAssistant } from './useAssistant';
import { useChatScroll } from './useChatScroll';

const CLOSE_MS = 170;
const ICONS = { search: Search, layers: Layers, gift: Gift, truck: Truck, claims: ClipboardList, vault: WalletCards };
const FULL_SCREEN = '(max-width: 749px), (max-height: 440px)'; // mismo corte que assistant.css
const THINKING = { thinking: 'Pensando', searching: 'Buscando en la tienda' };
const matches = (query) => window.matchMedia(query).matches;

/** "Pensando" al instante; si tarda, lo dice. */
function Thinking({ state }) {
  const [late, setLate] = useState('');
  useEffect(() => {
    setLate('');
    const timers = [
      setTimeout(() => setLate('Un momento más'), 5000),
      setTimeout(() => setLate('Está tardando más de lo normal'), 12000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [state]);
  const label = late || THINKING[state];
  return (
    <div className="assistant__msg is-bot">
      <div className="assistant__bubble assistant__thinking">
        <span key={label} className="assistant-word">{label}</span>
        <span className="assistant__dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}

/**
 * Chat del asistente. Se carga recién la primera vez que se abre (import dinámico
 * desde BotLauncher) y queda montado: si se cierra a mitad de una respuesta, al
 * volver a abrirlo está la respuesta. La charla en sí vive en useAssistant.
 */
export default function AssistantChat({ open, onClose, userId = null }) {
  const { messages, busy, pause, step, send, retry, answerLocally, stop, restart, settle } = useAssistant({ userId });
  const [draft, setDraft] = useState('');
  const [visible, setVisible] = useState(open);
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  const { listRef, contentRef, more, onScroll, goOn } = useChatScroll({ visible, messages, busy });

  const started = messages.length > 1;
  const thinking = busy === 'thinking' || busy === 'searching';
  const last = messages.at(-1);
  const answering = busy || last?.fresh;

  // Al cerrar queda montado lo que dura la salida.
  useEffect(() => {
    if (open) {
      setVisible(true);
      return undefined;
    }
    const timer = setTimeout(() => setVisible(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  // Al abrir se puede escribir directo. En táctil no: el teclado taparía la charla.
  useEffect(() => {
    if (open && visible) (matches('(hover: hover) and (pointer: fine)') ? inputRef : panelRef).current?.focus({ preventScroll: true });
  }, [open, visible]);

  // En el celular ocupa toda la pantalla: al ir a un producto, se cierra para verlo.
  useEffect(() => {
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    if (matches(FULL_SCREEN)) onClose();
  }, [pathname, onClose]);

  // Con el teclado del celular abierto, el panel ocupa solo lo que se ve.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!visible || !viewport) return undefined;
    const fit = () => {
      panelRef.current?.style.setProperty('--seen-height', `${viewport.height}px`);
      panelRef.current?.style.setProperty('--seen-top', `${viewport.offsetTop}px`);
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
    };
  }, [visible]);

  // El campo crece con el texto, hasta el máximo del CSS.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight}px`;
  }, [draft, visible]);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    // A pantalla completa Tab no se escapa a la página de atrás.
    if (e.key !== 'Tab' || !matches(FULL_SCREEN)) return;
    const stops = [...panelRef.current.querySelectorAll('a[href], button:not(:disabled), textarea, [tabindex="0"]')];
    const edge = e.shiftKey ? stops[0] : stops.at(-1);
    if (document.activeElement === edge || (e.shiftKey && document.activeElement === panelRef.current)) {
      e.preventDefault();
      (e.shiftKey ? stops.at(-1) : stops[0]).focus();
    }
  };

  const keepFocus = useCallback(() => {
    if (matches('(hover: hover) and (pointer: fine)')) inputRef.current?.focus({ preventScroll: true });
  }, []);

  const submit = (e) => {
    e?.preventDefault();
    if (send(draft)) {
      setDraft('');
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  const start = ({ label, reply, ask }) => {
    if (reply) answerLocally(label, reply);
    else send(ask);
    keepFocus();
  };

  if (!visible) return null;

  const pose = thinking ? 'sprite--bicho-piensa' : answering ? 'sprite--bicho-brazos' : last?.error ? '' : started ? 'sprite--bicho-guino' : 'sprite--bicho-hola';
  const announced = thinking ? THINKING[busy] : last?.role === 'bot' && !last.live && started ? last.text.replaceAll('**', '') : '';

  return (
    <section
      ref={panelRef}
      className={`assistant${open ? '' : ' is-closing'}`}
      role="dialog"
      aria-modal={matches(FULL_SCREEN) || undefined}
      aria-label="Asistente de PokeShop"
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <header className="assistant__head">
        <Sprite name="bicho" className={`${pose} assistant__avatar`} />
        <div className="assistant__title">
          <strong>Asistente PokeShop</strong>
          <span>Cartas, envíos, pagos y más</span>
        </div>
        {started && (
          <button type="button" className="assistant__icon" onClick={() => { restart(); keepFocus(); }} aria-label="Empezar una charla nueva" title="Charla nueva">
            <MessageSquarePlus size={19} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="assistant__icon" onClick={onClose} aria-label="Cerrar el asistente">
          <X size={21} aria-hidden="true" />
        </button>
      </header>

      <div className="assistant__body">
        {/* Lo nuevo se anuncia en la región de abajo, entero y una sola vez. */}
        <div className="assistant__log" ref={listRef} onScroll={onScroll} role="log" aria-live="off" aria-label="Conversación" tabIndex={0}>
          <div className="assistant__thread" ref={contentRef}>
            {messages.map((m) => (
              <AssistantMessage
                key={m.id}
                message={m}
                isLast={m === last}
                busy={busy}
                onSettled={settle}
                onRetry={(failed) => { retry(failed); keepFocus(); }}
                onChip={(chip) => { send(chip); keepFocus(); }}
              />
            ))}
            {!started && (
              <div className="assistant__starters">
                {STARTERS.map((option) => {
                  const Icon = ICONS[option.icon];
                  return (
                    <button key={option.label} type="button" onClick={() => start(option)}>
                      <Icon size={18} aria-hidden="true" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            )}
            {thinking && <Thinking state={busy} />}
          </div>
        </div>
        {more && (
          <button type="button" className="assistant__more" onClick={() => { goOn(); keepFocus(); }}>
            <ArrowDown size={15} aria-hidden="true" />
            {more === 'new' ? 'Ver respuesta' : 'Seguir leyendo'}
          </button>
        )}
      </div>

      <p className="sr-only" role="status">{announced}</p>

      {pause && <PauseNotice pause={pause} />}

      <form className="assistant__form" onSubmit={submit}>
        <div className="assistant__field">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
            }}
            rows={1}
            maxLength={ASSISTANT_MAX_LENGTH}
            placeholder={step ? (step.name ? 'Ej: 3778' : 'Ej: tomi3778') : 'Escribí tu consulta'}
            aria-label="Escribí tu consulta"
            autoComplete="off"
            enterKeyHint="send"
          />
          {busy ? (
            <button type="button" onClick={stop} aria-label="Detener la respuesta" title="Detener">
              <Square size={14} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" disabled={!draft.trim()} aria-label="Enviar">
              <ArrowUp size={20} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="assistant__hint">
          {draft.length >= ASSISTANT_MAX_LENGTH - 40
            ? `${draft.length} de ${ASSISTANT_MAX_LENGTH} caracteres`
            : step
              ? 'Solo para buscar tus claims: no se guarda ni pasa por la IA.'
              : 'Contesta con IA: puede equivocarse. No pases datos personales.'}
        </p>
      </form>
    </section>
  );
}
