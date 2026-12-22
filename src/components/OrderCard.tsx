import { format, parseISO } from "date-fns";
import type { Order, OrderStatus } from "../api/types";
import { formatRupees } from "../formatRupees";

const statusStyles: Record<OrderStatus, string> = {
  placed: "border-amber-300 bg-amber-100 text-amber-900",
  collected: "border-green-300 bg-green-100 text-green-900",
  cancelled: "border-red-300 bg-red-100 text-red-900",
};

type OrderCardProps = {
  order: Order;
  onCancel: () => void;
};

export default function OrderCard({ order, onCancel }: OrderCardProps) {
  return (
    <li className="rounded-xl border border-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id={order.id}
          tabIndex={-1}
          className="min-w-0 rounded text-lg leading-snug font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {order.devoteeName}
        </h2>
        <span
          className={`rounded-full border px-3 py-1 text-sm font-semibold capitalize ${statusStyles[order.status]}`}
        >
          {order.status}
        </span>
      </div>
      <p className="mt-1 text-sm text-stone-700">
        {order.id} · {order.phone}
      </p>
      <dl className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-4">
        <div>
          <dt className="text-sm text-stone-700">Collection date</dt>
          <dd>{format(parseISO(order.collectionDate), "d MMM yyyy")}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-700">Counter</dt>
          <dd>{order.counterName}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-700">Items</dt>
          {order.lines.map((line) => (
            <dd key={line.itemId}>
              {line.name} × {line.quantity}
            </dd>
          ))}
        </div>
        <div>
          <dt className="text-sm text-stone-700">Total</dt>
          <dd className="text-xl font-bold text-brand">
            {formatRupees(order.total)}
          </dd>
        </div>
      </dl>
      {order.status === "placed" && (
        <button
          type="button"
          aria-label={`Cancel order ${order.id}`}
          onClick={onCancel}
          className="mt-4 min-h-11 rounded-lg border border-red-700 bg-white px-4 font-semibold text-red-700 shadow-sm transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          Cancel order
        </button>
      )}
    </li>
  );
}
