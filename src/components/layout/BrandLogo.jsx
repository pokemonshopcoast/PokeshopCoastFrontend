import Link from '@/components/ui/Link';
import Sprite from '@/components/ui/Sprite';

/** Logo de la marca (va dentro de app/sprites.css). Hoy solo en el pie. */
export default function BrandLogo({ className = '' }) {
  return (
    <Link href="/" aria-label="PokeShop Coast — inicio" className={`brand-logo ${className}`}>
      <Sprite name="logo" className="brand-logo__img" />
    </Link>
  );
}
