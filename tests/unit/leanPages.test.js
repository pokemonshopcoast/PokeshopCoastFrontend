import { describe, expect, it } from 'vitest';
import { productForCard, productForPurchase, productView } from '@/domain/product';
import { menuImages, withMenuImages } from '@/components/header/menuData';
import { toCartLine } from '@/domain/cart';
import { MAIN_MENU } from '@/config/navigation';
import { MOCK_PRODUCTS } from '@/mocks/data/products';

/** Lo que recibe un componente del navegador queda escrito en la página guardada: va solo lo que se usa. */
describe('datos que viajan en las páginas guardadas', () => {
  const products = [
    ...MOCK_PRODUCTS,
    { ...MOCK_PRODUCTS[0], in_stock: false, stock_quantity: 0, is_outlet: true, damage_note: 'Punta doblada', seo: { json_ld: {} }, gallery: [{}] },
  ];

  it('la card se ve igual con el producto recortado', () => {
    for (const product of products) expect(productView(productForCard(product))).toEqual(productView(product));
  });

  it('la compra conserva precio, descuento, stock y lo que guarda el carrito', () => {
    for (const product of products) {
      const lean = productForPurchase(product);
      const { price, compareAtPrice, discountPercent, stockStatus, maxQuantity } = productView(product);
      expect(productView(lean)).toMatchObject({ price, compareAtPrice, discountPercent, stockStatus, maxQuantity });
      expect(toCartLine(lean, 1)).toEqual(toCartLine(product, 1));
      expect(lean).not.toHaveProperty('seo');
      expect(lean).not.toHaveProperty('description');
    }
  });

  it('el menú se rearma igual en el navegador con solo las fotos', () => {
    const resolved = MAIN_MENU.map((item) =>
      item.blocks ? { ...item, blocks: item.blocks.map(({ title, href }, i) => ({ title, href, image: `/${item.id}-${i}.webp` })) } : item
    );
    expect(withMenuImages(MAIN_MENU, menuImages(resolved))).toEqual(resolved);
  });
});
