import { useEffect, useRef } from "react";
import { Link } from "react-router";
import type { Order } from "../api/types";
import { formatRupees } from "../formatRupees";

export default function OrderConfirmation({ order }: { order: Order }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="space-y-6">
      <title>Order placed | Prasadam Pre-order</title>
      <h1
        id="page-title"
        ref={headingRef}
        tabIndex={-1}
        className="text-3xl font-bold tracking-tight text-brand outline-none"
      >
        Order placed
      </h1>
      <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-xl border border-line border-l-4 border-l-accent bg-white p-5 shadow-sm">
        <dt className="text-stone-700">Order number</dt>
        <dd className="font-semibold">{order.id}</dd>
        <dt className="text-stone-700">Collection counter</dt>
        <dd className="font-semibold">{order.counterName}</dd>
        <dt className="text-stone-700">Total</dt>
        <dd className="text-lg font-bold text-brand">
          {formatRupees(order.total)}
        </dd>
      </dl>
      <Link
        to={`/?${new URLSearchParams({ temple: order.templeId })}`}
        className="inline-flex min-h-11 items-center rounded-lg font-medium text-brand underline underline-offset-4 hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Back to items
      </Link>
    </div>
  );
}
