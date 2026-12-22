import { format, parseISO } from "date-fns";
import type { Order, OrderStatus } from "../api/types";
import { formatRupees } from "../formatRupees";

const statusStyles: Record<OrderStatus, string> = {
  placed: "bg-amber-100 text-amber-900",
  collected: "bg-green-100 text-green-900",
  cancelled: "bg-red-100 text-red-900",
};

type OrderCardProps = {
  order: Order;
  onCancel: () => void;
};

export default function OrderCard({ order, onCancel }: OrderCardProps) {
  return (
    <li className="rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="min-w-0 text-lg font-semibold break-words">
          {order.devoteeName}
        </h2>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${statusStyles[order.status]}`}
        >
          {order.status}
        </span>
      </div>
      <p className="text-sm text-stone-600">
        {order.id} · {order.phone}
      </p>
      <dl className="mt-3 grid gap-3 sm:grid-cols-4">
        <div>
          <dt className="text-sm text-stone-600">Collection</dt>
          <dd>{format(parseISO(order.collectionDate), "d MMM yyyy")}</dd>
          <dd>{order.counterName}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-sm text-stone-600">Items</dt>
          {order.lines.map((line) => (
            <dd key={line.itemId}>
              {line.name} × {line.quantity}
            </dd>
          ))}
        </div>
        <div>
          <dt className="text-sm text-stone-600">Total</dt>
          <dd className="font-semibold">{formatRupees(order.total)}</dd>
        </div>
      </dl>
      {order.status === "placed" && (
        <button
          type="button"
          aria-label={`Cancel order ${order.id}`}
          onClick={onCancel}
          className="mt-3 min-h-11 rounded border border-red-700 px-4 font-medium text-red-700"
        >
          Cancel order
        </button>
      )}
    </li>
  );
}
