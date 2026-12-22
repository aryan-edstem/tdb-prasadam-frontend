import { useEffect, useRef } from "react";
import { Link } from "react-router";
import type { Order } from "../api/types";
import { formatRupees } from "../formatRupees";

export default function OrderConfirmation({ order }: { order: Order }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="space-y-6">
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold">
        Order placed
      </h1>
      <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg border border-stone-200 bg-white p-4">
        <dt>Order number</dt>
        <dd className="font-semibold">{order.id}</dd>
        <dt>Collection counter</dt>
        <dd className="font-semibold">{order.counterName}</dd>
        <dt>Total</dt>
        <dd className="font-semibold">{formatRupees(order.total)}</dd>
      </dl>
      <Link
        to={`/?${new URLSearchParams({ temple: order.templeId })}`}
        className="inline-block underline underline-offset-4"
      >
        Back to items
      </Link>
    </div>
  );
}
