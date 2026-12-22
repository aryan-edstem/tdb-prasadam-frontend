import type { PrasadamItem } from "../api/types";
import { formatRupees } from "../formatRupees";

type ItemCardProps = {
  item: PrasadamItem;
};

export default function ItemCard({ item }: ItemCardProps) {
  return (
    <article className="flex h-full items-center justify-between gap-4 rounded-lg border border-stone-200 bg-white p-4">
      <div className="min-w-0">
        <h2 className="font-semibold break-words">{item.name}</h2>
        <p className="text-stone-700">{formatRupees(item.price)}</p>
      </div>
    </article>
  );
}
