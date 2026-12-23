'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addLine, itemCount, setLineQuantity, subtotalOf, syncLines } from '@/domain/cart';
import { toVaultLine } from '@/domain/vault';

const NO_DISCOUNT = { discountCode: null, discountPercent: 0, discountFixed: 0, discountMinTotal: 0, discountExcludesSealed: false };

/** Solo estado + orquestación. Las reglas viven en src/domain/cart.js. */
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      // Cartas del vault elegidas para este envío: ya están pagas, no suman al subtotal.
      vault: [],
      ...NO_DISCOUNT,
      isOpen: false,

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),

      /** true si entró al menos una unidad. */
      add: (product, qty = 1) => {
        const { items, added } = addLine(get().items, product, qty);
        if (added) set({ items });
        return added;
      },
      setQuantity: (id, quantity) => set({ items: setLineQuantity(get().items, id, quantity) }),
      remove: (id) => set({ items: get().items.filter((item) => item.id !== id) }),
      sync: (freshProducts) => set({ items: syncLines(get().items, freshProducts) }),
      clear: () => set({ items: [], vault: [], ...NO_DISCOUNT }),

      setVault: (cards) => set({ vault: cards.map(toVaultLine) }),
      /** Un claim entero: lo suma, o lo saca si ya estaba todo elegido. */
      toggleClaim: (cards) => {
        const { vault } = get();
        const ids = cards.map((card) => card.id);
        const rest = vault.filter((card) => !ids.includes(card.id));
        const wasAll = vault.length - rest.length === cards.length;
        set({ vault: wasAll ? rest : [...rest, ...cards.map(toVaultLine)] });
      },
      toggleVault: (card) => {
        const { vault } = get();
        set({ vault: vault.some((c) => c.id === card.id) ? vault.filter((c) => c.id !== card.id) : [...vault, toVaultLine(card)] });
      },
      /** Deja solo las que siguen disponibles (`ids`); si no cambia nada, no redibuja. */
      keepVault: (ids) => {
        const kept = get().vault.filter((card) => ids.includes(card.id));
        if (kept.length !== get().vault.length) set({ vault: kept });
      },

      applyDiscount: ({ code, percent = 0, fixed = 0, min_order_total: minTotal = 0, excludes_sealed: excludesSealed = false }) =>
        set({
          discountCode: code,
          discountPercent: Number(percent) || 0,
          discountFixed: Number(fixed) || 0,
          discountMinTotal: Number(minTotal) || 0,
          discountExcludesSealed: Boolean(excludesSealed),
        }),
      clearDiscount: () => set(NO_DISCOUNT),
    }),
    {
      name: 'pokeshop-coast-cart',
      // v2: los carritos de antes de conectar el backend real tenían productos
      // de prueba que no existen. Se descartan una vez al actualizar.
      version: 2,
      migrate: () => ({ items: [], ...NO_DISCOUNT }),
      partialize: ({ items, vault, discountCode, discountPercent, discountFixed, discountMinTotal, discountExcludesSealed }) => ({
        items,
        vault,
        discountCode,
        discountPercent,
        discountFixed,
        discountMinTotal,
        discountExcludesSealed,
      }),
    }
  )
);

export const selectCount = (state) => itemCount(state.items) + state.vault.length;
export const selectSubtotal = (state) => subtotalOf(state.items);
