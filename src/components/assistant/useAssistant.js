'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  botMessage,
  claimsStep,
  contextOf,
  errorMessage,
  GREETING,
  loadConversation,
  loadPause,
  pauseFrom,
  saveConversation,
  savePause,
  toBotMessage,
  userMessage,
} from '@/domain/assistant';
import { getServices } from '@/services/container';

// Las respuestas sin IA llegan al instante: sin este mínimo el "Pensando" sería un parpadeo.
const MIN_THINKING_MS = 450;
// Sin novedades del servidor por este tiempo, se corta y se ofrece reintentar.
const IDLE_MS = 25000;
const STOPPED = 'stopped';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * La charla: mensajes, respuesta que va llegando, errores con reintento y cupo de la IA.
 *
 * `busy`: null | 'thinking' | 'searching' | 'answering'
 * Mensaje `live`: se está escribiendo. `fresh`: acaba de llegar (aparece de a palabras).
 * `step`: se le está pidiendo quién es para buscar sus claims (null = no).
 * `userId`: al cambiar de cuenta se borra lo privado que haya en la charla.
 */
export function useAssistant({ userId = null } = {}) {
  const [messages, setMessages] = useState(loadConversation);
  const [busy, setBusy] = useState(null);
  const [pause, setPause] = useState(loadPause);
  const [step, setStep] = useState(null);
  const waiting = useRef(null);
  waiting.current = step;
  const current = useRef(null); // { controller } de la consulta en curso
  const latest = useRef(messages);
  latest.current = messages;

  useEffect(() => saveConversation(messages), [messages]);
  useEffect(() => savePause(pause), [pause]);
  useEffect(() => () => current.current?.abort(STOPPED), []);

  // El aviso se va solo cuando vuelve a haber cupo.
  useEffect(() => {
    if (!pause) return undefined;
    const timer = setTimeout(() => setPause(null), Math.min(Math.max(0, pause.until - Date.now()), 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [pause]);

  // Entró, salió o cambió de cuenta: lo que se mostró de la anterior no queda a la vista de nadie.
  const lastUser = useRef(userId);
  useEffect(() => {
    const before = lastUser.current;
    if (before === userId) return;
    lastUser.current = userId;
    if (before && current.current) {
      const controller = current.current;
      current.current = null;
      controller.abort(STOPPED);
      setBusy(null);
    }
    setStep(null);
    setMessages((prev) => {
      const rest = prev.filter((m) => !m.private);
      return rest.length ? rest : [GREETING];
    });
  }, [userId]);

  const ask = useCallback(async (question, before) => {
    const controller = new AbortController();
    current.current = controller;
    setBusy('thinking');

    let idle;
    const alive = () => {
      clearTimeout(idle);
      idle = setTimeout(() => controller.abort(new DOMException('Sin respuesta', 'TimeoutError')), IDLE_MS);
    };
    alive();

    const minimum = wait(MIN_THINKING_MS);
    let ready = false;
    let written = '';
    const live = { ...botMessage('…'), live: true, fresh: true };
    // Lo que ya llegó pasa a la charla; si todavía no hay nada, no hay mensaje.
    const show = () => {
      if (!ready || current.current !== controller) return;
      setMessages((prev) => [...prev.filter((m) => m.id !== live.id), ...(written.trim() ? [{ ...live, text: written.trim() }] : [])]);
      if (written.trim()) setBusy('answering');
    };
    minimum.then(() => {
      ready = true;
      if (written) show();
    });
    const finish = (message, asked = {}) =>
      setMessages((prev) => {
        const rest = prev.filter((m) => m.id !== live.id);
        // La pregunta queda marcada igual que la respuesta.
        if (rest.at(-1)?.role === 'user') rest[rest.length - 1] = { ...rest.at(-1), ...asked };
        return [...rest, { ...message, id: live.id, fresh: true }];
      });

    try {
      const { reply, ai, private: isPrivate = false, step: next = null } = await getServices().assistant.chat(
        { message: question, ...contextOf(before), claims: waiting.current },
        {
          signal: controller.signal,
          onStatus(state) {
            alive();
            written = '';
            show();
            setBusy(state === 'searching' ? 'searching' : 'thinking');
          },
          onText(piece) {
            alive();
            written += piece;
            show();
          },
        },
      );
      await minimum;
      if (current.current !== controller) return;
      finish({ ...toBotMessage(reply), private: isPrivate }, { private: isPrivate });
      setStep(claimsStep(next));
      if (ai) setPause(ai.used ? null : pauseFrom(ai));
    } catch (error) {
      if (current.current !== controller) return;
      if (controller.signal.reason === STOPPED) finish(written.trim() ? botMessage(written) : { ...botMessage('Detuviste la respuesta.'), retry: question });
      else finish(errorMessage(error, question));
    } finally {
      clearTimeout(idle);
      if (current.current === controller) {
        current.current = null;
        setBusy(null);
      }
    }
  }, []);

  /** Devuelve false si no se mandó (vacío, o todavía contestando). */
  const send = useCallback(
    (value) => {
      // Mientras se le pide quién es, lo que escribe es privado hasta que el backend diga lo contrario.
      const message = { ...userMessage(value), private: Boolean(waiting.current) };
      if (!message.text || current.current) return false;
      const before = latest.current.map((m) => (m.retry ? { ...m, retry: '' } : m));
      setMessages([...before, message]);
      ask(message.text, before);
      return true;
    },
    [ask],
  );

  /** Vuelve a mandar la pregunta que falló: saca el error y NO repite el mensaje del cliente. */
  const retry = useCallback(
    (failed) => {
      if (current.current) return;
      const rest = latest.current.filter((m) => m.id !== failed.id);
      setMessages(rest);
      ask(failed.retry, rest.at(-1)?.role === 'user' ? rest.slice(0, -1) : rest);
    },
    [ask],
  );

  /** Opción del saludo que se contesta acá, sin ir al servidor. */
  const answerLocally = useCallback((question, answer) => {
    if (current.current) return;
    setStep(null);
    setMessages((prev) => [...prev, userMessage(question), { ...botMessage(answer), fresh: true }]);
  }, []);

  const stop = useCallback(() => current.current?.abort(STOPPED), []);

  const restart = useCallback(() => {
    const controller = current.current;
    current.current = null;
    controller?.abort(STOPPED);
    setBusy(null);
    setStep(null);
    setMessages([GREETING]);
  }, []);

  /** Terminó de aparecer: no se vuelve a animar al reabrir el chat. */
  const settle = useCallback((id) => {
    setMessages((prev) => prev.map((m) => (m.id === id && m.fresh ? { ...m, fresh: false } : m)));
  }, []);

  return { messages, busy, pause, step, send, retry, answerLocally, stop, restart, settle };
}
