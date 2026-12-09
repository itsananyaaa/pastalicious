import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createValidatedStorage } from '@/lib/storage';

const preorderPersistedSchema = z.object({
  items: z.record(z.string(), z.number().int().min(1).max(99)),
});

export interface PreorderState {
  items: Record<string, number>;
  addItem: (dishId: string, qty?: number) => void;
  setQty: (dishId: string, qty: number) => void;
  increment: (dishId: string) => void;
  decrement: (dishId: string) => void;
  removeItem: (dishId: string) => void;
  clear: () => void;
}

export const PREORDER_STORAGE_KEY = 'pastalicious.preorder.v1';

export const usePreorderStore = create<PreorderState>()(
  persist(
    (set) => ({
      items: {},
      addItem: (dishId, qty = 1) =>
        set((state) => {
          const current = state.items[dishId] ?? 0;
          const next = Math.min(99, current + Math.max(1, qty));
          return { items: { ...state.items, [dishId]: next } };
        }),
      setQty: (dishId, qty) =>
        set((state) => {
          if (qty <= 0) {
            const next = { ...state.items };
            delete next[dishId];
            return { items: next };
          }
          return { items: { ...state.items, [dishId]: Math.min(99, Math.round(qty)) } };
        }),
      increment: (dishId) =>
        set((state) => {
          const current = state.items[dishId] ?? 0;
          return { items: { ...state.items, [dishId]: Math.min(99, current + 1) } };
        }),
      decrement: (dishId) =>
        set((state) => {
          const current = state.items[dishId] ?? 0;
          if (current <= 1) {
            const next = { ...state.items };
            delete next[dishId];
            return { items: next };
          }
          return { items: { ...state.items, [dishId]: current - 1 } };
        }),
      removeItem: (dishId) =>
        set((state) => {
          const next = { ...state.items };
          delete next[dishId];
          return { items: next };
        }),
      clear: () => set({ items: {} }),
    }),
    {
      name: PREORDER_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() =>
        createValidatedStorage(preorderPersistedSchema, { optionalConsentGated: true }),
      ),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
