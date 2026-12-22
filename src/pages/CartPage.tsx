import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { getTemples } from "../api/mockApi";
import type { Temple } from "../api/types";
import { cartTotal, useCartLines, useCartStore } from "../cartStore";
import ErrorMessage from "../components/ErrorMessage";
import OrderForm from "../components/OrderForm";
import { formatRupees } from "../formatRupees";

const buttonClassName =
  "min-h-11 min-w-11 rounded-lg border border-control bg-white px-3 font-semibold text-brand shadow-sm transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-600 disabled:shadow-none";

const titleClassName =
  "text-3xl font-bold tracking-tight text-brand outline-none";

const statusClassName =
  "rounded-xl border border-dashed border-line bg-white px-4 py-8 text-center text-stone-700";

export default function CartPage() {
  const [searchParams] = useSearchParams();
  const temples = useQuery({ queryKey: ["temples"], queryFn: getTemples });
  const selectedTemple =
    temples.data?.find(({ id }) => id === searchParams.get("temple")) ??
    temples.data?.at(0);

  if (selectedTemple) {
    return <TempleCart key={selectedTemple.id} temple={selectedTemple} />;
  }

  return (
    <div className="space-y-6">
      <h1 className={titleClassName}>Your cart</h1>
      {temples.isPending && (
        <p role="status" className={statusClassName}>
          Loading cart…
        </p>
      )}
      {temples.isLoadingError && (
        <ErrorMessage
          message="We could not load your cart. Your items are still saved."
          onRetry={() => void temples.refetch()}
        />
      )}
      {temples.data && (
        <p role="status" className={statusClassName}>
          No temples are available.
        </p>
      )}
    </div>
  );
}

function TempleCart({ temple }: { temple: Temple }) {
  const lines = useCartLines(temple.id);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const [detailsValid, setDetailsValid] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <div className="space-y-6">
      <h1 ref={headingRef} tabIndex={-1} className={titleClassName}>
        Your {temple.name} cart
      </h1>
      <Link
        to={`/?${new URLSearchParams({ temple: temple.id })}`}
        className="inline-flex min-h-11 items-center rounded-lg font-medium text-brand underline underline-offset-4 hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Back to items
      </Link>
      {lines.length === 0 ? (
        <p className={statusClassName}>Your cart is empty.</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-4">
            <ul className="space-y-4">
              {lines.map(({ itemId, name, price, quantity }) => (
                <li
                  key={itemId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-5 shadow-sm"
                >
                  <div className="min-w-0">
                    <h2 className="text-lg leading-snug font-semibold break-words">
                      {name}
                    </h2>
                    <p className="text-stone-700">{formatRupees(price)} each</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${name}`}
                      disabled={quantity <= 1}
                      onClick={() =>
                        setQuantity(temple.id, itemId, quantity - 1)
                      }
                      className={buttonClassName}
                    >
                      −
                    </button>
                    <output
                      aria-label={`Quantity of ${name}`}
                      className="min-w-8 text-center font-semibold"
                    >
                      {quantity}
                    </output>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${name}`}
                      onClick={() =>
                        setQuantity(temple.id, itemId, quantity + 1)
                      }
                      className={buttonClassName}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${name}`}
                      onClick={() => {
                        removeItem(temple.id, itemId);
                        headingRef.current?.focus();
                      }}
                      className={buttonClassName}
                    >
                      Remove
                    </button>
                    <p className="ml-2 text-lg font-bold text-brand">
                      {formatRupees(price * quantity)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="rounded-xl border border-line border-l-4 border-l-accent bg-white p-5 text-2xl font-bold text-brand shadow-sm">
              Total: {formatRupees(cartTotal(lines))}
            </p>
          </div>
          <section
            aria-labelledby="collection-details"
            onChange={() => setDetailsValid(false)}
            className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-sm"
          >
            <h2
              id="collection-details"
              className="text-xl font-bold text-brand"
            >
              Collection details
            </h2>
            <OrderForm
              templeId={temple.id}
              onSubmit={() => setDetailsValid(true)}
            />
            <p role="status" className="font-medium text-brand">
              {detailsValid &&
                "Your details are valid. No order has been placed yet."}
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
