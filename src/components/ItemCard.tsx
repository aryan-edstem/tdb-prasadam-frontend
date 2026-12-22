import type { PrasadamItem } from "../api/types";
import { formatRupees } from "../formatRupees";
import AddToCartButton from "./AddToCartButton";

type ItemCardProps = {
  item: PrasadamItem;
};

export default function ItemCard({ item }: ItemCardProps) {
  return (
    <article className="flex h-full flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-5 shadow-sm transition hover:border-accent hover:shadow-md">
      <div className="min-w-0">
        <h2 className="text-lg leading-snug font-semibold break-words">
          {item.name}
        </h2>
        <p className="mt-1 text-xl font-bold text-brand">
          {formatRupees(item.price)}
        </p>
      </div>
      <AddToCartButton item={item} />
    </article>
  );
}
