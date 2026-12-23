/**
 * Imagen chica que ya viene en el CSS (app/sprites.css): banderas, insignias, logo y bicho.
 * No suma pedidos a Vercel. Sin `label` es decorativa y los lectores de pantalla la saltean.
 */
export default function Sprite({ name, label, className = '', style }) {
  const a11y = label ? { role: 'img', 'aria-label': label, title: label } : { 'aria-hidden': true };
  return <span className={`sprite sprite--${name} ${className}`} style={style} {...a11y} />;
}
