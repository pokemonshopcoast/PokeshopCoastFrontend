'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

const AIR = 14; // aire arriba de la respuesta
const NEAR = 48; // a esta distancia del final se considera que está leyendo lo último

/**
 * Qué parte de la charla se ve.
 *
 * Una respuesta se sigue mientras entra; si es más larga que la pantalla, se frena
 * con el comienzo arriba, para leerla desde el principio, y aparece "Seguir leyendo".
 * Si la persona subió a releer, no se la mueve: se avisa que hay respuesta nueva.
 */
export function useChatScroll({ visible, messages, busy }) {
  const listRef = useRef(null);
  const contentRef = useRef(null);
  const following = useRef(true);
  const previousTop = useRef(0);
  const [more, setMore] = useState(null); // null | 'more' | 'new'
  const last = messages.at(-1);
  const latest = useRef(last);
  latest.current = last;

  const follow = useCallback((smooth = false) => {
    const list = listRef.current;
    if (!list) return;
    const bottom = list.scrollHeight - list.clientHeight;
    const message = latest.current;
    const row = message?.role === 'bot' && message.id ? list.querySelector(`[data-id="${message.id}"]`) : null;
    if (!following.current) {
      setMore(bottom - list.scrollTop > NEAR ? 'new' : null);
      return;
    }
    const target = Math.max(0, row ? Math.min(bottom, row.offsetTop - AIR) : bottom);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ top: target, behavior: smooth && !calm ? 'smooth' : 'auto' });
    setMore(bottom - target > NEAR ? 'more' : null);
  }, []);

  // Al abrir, lo último de la charla.
  useEffect(() => {
    if (!visible) return;
    following.current = true;
    previousTop.current = 0;
    follow();
  }, [visible, follow]);

  // Mandó algo: siempre se baja, aunque estuviera releyendo.
  useEffect(() => {
    if (last?.role === 'user') following.current = true;
    follow(true);
  }, [last?.id, last?.role, busy, follow]);

  // Cada palabra, tarjeta o foto que agranda la charla.
  useEffect(() => {
    const content = contentRef.current;
    if (!visible || !content || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => follow(!latest.current?.fresh));
    observer.observe(content);
    observer.observe(listRef.current);
    return () => observer.disconnect();
  }, [visible, follow]);

  const onScroll = useCallback(() => {
    const list = listRef.current;
    const left = list.scrollHeight - list.clientHeight - list.scrollTop;
    if (left < NEAR) following.current = true;
    else if (list.scrollTop < previousTop.current - 2) following.current = false;
    previousTop.current = list.scrollTop;
    if (left < NEAR) setMore(null);
  }, []);

  /** Botón: a la respuesta nueva, o una pantalla más abajo. */
  const goOn = useCallback(() => {
    const list = listRef.current;
    if (!following.current) {
      following.current = true;
      follow(true);
      return;
    }
    following.current = false;
    list.scrollBy({ top: list.clientHeight - 60, behavior: 'smooth' });
  }, [follow]);

  return { listRef, contentRef, more, onScroll, goOn };
}
