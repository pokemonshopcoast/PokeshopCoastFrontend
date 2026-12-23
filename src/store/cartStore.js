'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addLine, itemCount, setLineQuantity, subtotalOf, syncLines } from '@/domain/cart';
import { groupByClaim, syncSelection } from '@/domain/vault';

const NO_DISCOUNT = { discountCode: null, discountPercent: 0, discountFixed: 0, discountMinTotal: 0, discountExcludesSealed: false };

/** Solo estado + orquestación. Las reglas viven en src/domain/cart.js. */
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      // Las cartas de las claims elegidas para este envío: ya están abonadas, no suman al subtotal.
      // Se eligen y se sacan por claim entera (toggleClaim), nunca de a una.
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

      setVault: (cards) => set({ vault: cards }),
      /** Una claim entera: la suma, o la saca si ya estaba. */
      toggleClaim: (cards) => {
        const { vault } = get();
        const ids = cards.map((card) => card.id);
        const rest = vault.filter((card) => !ids.includes(card.id));
        const wasAll = vault.length - rest.length === cards.length;
        set({ vault: wasAll ? rest : [...rest, ...cards] });
      },
      /** Pone lo elegido al día con el vault; si no cambia nada, no redibuja. */
      syncVault: (lots) => {
        const { vault } = get();
        const fresh = syncSelection(vault, lots);
        const same = fresh.length === vault.length && fresh.every((card) => vault.some((c) => c.id === card.id && c.date === card.date));
        if (!same) set({ vault: fresh });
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
      // v3: las cartas del vault pasan a elegirse por claim entera (llevan su fecha).
      version: 3,
      migrate: (state, version) => (version < 2 ? { items: [], ...NO_DISCOUNT } : { ...state, vault: [] }),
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

export const selectCount = (state) => itemCount(state.items) + groupByClaim(state.vault).length;
export const selectSubtotal = (state) => subtotalOf(state.items);
