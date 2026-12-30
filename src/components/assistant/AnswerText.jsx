'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseAnswer } from '@/domain/assistant';

const WORDS_PER_SECOND = 32;
// Por más texto que llegue junto, lo pendiente termina de aparecer en este tiempo.
const CATCH_UP_SECONDS = 1.1;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Bloques con sus palabras numeradas de corrido, para saber cuáles ya se ven. */
function wordsOf(text) {
  let order = 0;
  const blocks = parseAnswer(text).map((block) => ({
    type: block.type,
    words: block.parts.flatMap((part) =>
      part.text.split(/(\s+)/).filter(Boolean).map((word) => ({ word, bold: part.bold, order: word.trim() ? (order += 1) : order })),
    ),
  }));
  return { blocks, total: order };
}

/**
 * Respuesta del bicho. Con `animate`, las palabras van apareciendo a ritmo parejo
 * aunque el servidor las mande de a tandas; si llega mucho junto, acelera.
 * Texto plano siempre: React escapa todo y no se arma ningún link.
 */
export default function AnswerText({ text, animate = false, live = false, onSettled }) {
  const { blocks, total } = useMemo(() => wordsOf(text), [text]);
  const [shown, setShown] = useState(() => (animate && !reducedMotion() ? 0 : Infinity));
  const progress = useRef(0);
  const settled = useRef(onSettled);
  settled.current = onSettled;

  useEffect(() => {
    if (shown === Infinity) return undefined;
    let frame;
    let last = performance.now();
    const speed = Math.max(WORDS_PER_SECOND, (total - progress.current) / CATCH_UP_SECONDS);
    const tick = (now) => {
      progress.current = Math.min(total, progress.current + ((now - last) / 1000) * speed);
      last = now;
      setShown(Math.floor(progress.current));
      if (progress.current < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // Se retoma cuando llega más texto (cambia el total).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const complete = !live && shown >= total;
  useEffect(() => {
    if (animate && complete) settled.current?.();
  }, [animate, complete]);

  const items = blocks.map(({ type, words }, i) => {
    if (words[0].order > shown) return null;
    const content = words.map(({ word, bold, order }, j) => {
      if (order > shown) return null;
      if (!word.trim()) return ' ';
      const Tag = bold ? 'strong' : 'span';
      return <Tag key={j} className={animate ? 'assistant-word' : undefined}>{word}</Tag>;
    });
    return type === 'li' ? <li key={i}>{content}</li> : <p key={i}>{content}</p>;
  });

  // Los renglones seguidos de una lista van juntos en un solo <ul>.
  const out = [];
  items.forEach((item, i) => {
    if (!item) return;
    if (item.type !== 'li') out.push(item);
    else if (Array.isArray(out.at(-1))) out.at(-1).push(item);
    else out.push(Object.assign([item], { at: i }));
  });
  return <div className="assistant__text">{out.map((item) => (Array.isArray(item) ? <ul key={`l${item.at}`}>{item}</ul> : item))}</div>;
}
