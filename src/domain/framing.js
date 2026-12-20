/** Encuadre del admin → variables CSS (--pb-m* celular, --pb-d* compu). Valores fuera de rango vuelven al centro. */
export function framingStyle(framing) {
  const num = (value, fallback, low, high) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(Math.max(n, low), high) : fallback;
  };
  const style = {};
  [['m', framing?.mobile], ['d', framing?.desktop]].forEach(([key, view]) => {
    style[`--pb-${key}x`] = `${num(view?.x, 50, 0, 100)}%`;
    style[`--pb-${key}y`] = `${num(view?.y, 50, 0, 100)}%`;
    style[`--pb-${key}z`] = num(view?.zoom, 1, 1, 3);
  });
  return style;
}
