import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OrderLine, PrasadamItem } from "./api/types";

const savedCartSchema = z.object({
  linesByTemple: z.record(
    z.string(),
    z.array(
      z.object({
        itemId: z.string(),
        name: z.string(),
        price: z.number().nonnegative(),
        quantity: z.number().int().min(1),
      }),
    ),
  ),
});

type CartStore = {
  linesByTemple: Record<string, OrderLine[]>;
  addItem: (item: PrasadamItem) => void;
  setQuantity: (templeId: string, itemId: string, quantity: number) => void;
  removeItem: (templeId: string, itemId: string) => void;
  clearCart: (
    templeId: string,
    orderedLines: Pick<OrderLine, "itemId" | "quantity">[],
  ) => void;
};

const noLines: OrderLine[] = [];

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => {
      const linesFor = (templeId: string) =>
        get().linesByTemple[templeId] ?? noLines;
      const saveLines = (templeId: string, lines: OrderLine[]) =>
        set({ linesByTemple: { ...get().linesByTemple, [templeId]: lines } });

      return {
        linesByTemple: {},
        addItem: ({ id, templeId, name, price }) => {
          const lines = linesFor(templeId);
          const existing = lines.find((line) => line.itemId === id);
          const quantity = (existing?.quantity ?? 0) + 1;
          const added = { itemId: id, name, price, quantity };
          saveLines(
            templeId,
            existing
              ? lines.map((line) => (line === existing ? added : line))
              : [...lines, added],
          );
        },
        setQuantity: (templeId, itemId, quantity) => {
          if (!Number.isInteger(quantity) || quantity < 1) return;
          saveLines(
            templeId,
            linesFor(templeId).map((line) =>
              line.itemId === itemId ? { ...line, quantity } : line,
            ),
          );
        },
        removeItem: (templeId, itemId) =>
          saveLines(
            templeId,
            linesFor(templeId).filter((line) => line.itemId !== itemId),
          ),
        clearCart: (templeId, orderedLines) =>
          saveLines(
            templeId,
            linesFor(templeId)
              .map((line) => {
                const ordered = orderedLines.find(
                  ({ itemId }) => itemId === line.itemId,
                );
                return {
                  ...line,
                  quantity: line.quantity - (ordered?.quantity ?? 0),
                };
              })
              .filter(({ quantity }) => quantity > 0),
          ),
      };
    },
    {
      name: "prasadam-cart",
      partialize: ({ linesByTemple }) => ({ linesByTemple }),
      merge: (saved, current) => {
        const result = savedCartSchema.safeParse(saved);
        return result.success ? { ...current, ...result.data } : current;
      },
    },
  ),
);

export function useCartLines(templeId: string): OrderLine[] {
  return useCartStore((state) => state.linesByTemple[templeId] ?? noLines);
}

export function cartTotal(lines: OrderLine[]): number {
  return lines.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
}
