import type { PrasadamItem } from "../api/types";
import { useCartLines, useCartStore } from "../cartStore";

type AddToCartButtonProps = {
  item: PrasadamItem;
};

export default function AddToCartButton({ item }: AddToCartButtonProps) {
  const addItem = useCartStore((state) => state.addItem);
  const line = useCartLines(item.templeId).find(
    ({ itemId }) => itemId === item.id,
  );
  const quantity = line?.quantity ?? 0;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        aria-label={`Add to cart: ${item.name}`}
        disabled={!item.active}
        onClick={() => addItem(item)}
        className="min-h-11 rounded-md bg-amber-800 px-4 font-medium text-white hover:bg-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800 disabled:cursor-not-allowed disabled:bg-stone-500"
      >
        Add to cart
      </button>
      <span role="status">{quantity > 0 && `${quantity} in cart`}</span>
    </div>
  );
}
