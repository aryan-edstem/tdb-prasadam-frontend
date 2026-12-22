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
  "min-h-11 min-w-11 rounded-md border border-stone-500 bg-white px-3 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800 disabled:cursor-not-allowed disabled:text-stone-400";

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
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Your cart</h1>
      {temples.isPending && <p role="status">Loading cart…</p>}
      {temples.isError && (
        <ErrorMessage
          message="We could not load your cart. Your items are still saved."
          onRetry={() => void temples.refetch()}
        />
      )}
      {temples.data && <p role="status">No temples are available.</p>}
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
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold">
        Your {temple.name} cart
      </h1>
      <Link
        to={`/?${new URLSearchParams({ temple: temple.id })}`}
        className="inline-block underline underline-offset-4"
      >
        Back to items
      </Link>
      {lines.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <>
          <ul className="space-y-3">
            {lines.map(({ itemId, name, price, quantity }) => (
              <li
                key={itemId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white p-4"
              >
                <div className="min-w-0">
                  <h2 className="font-semibold break-words">{name}</h2>
                  <p className="text-stone-700">{formatRupees(price)} each</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${name}`}
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(temple.id, itemId, quantity - 1)}
                    className={buttonClassName}
                  >
                    −
                  </button>
                  <output
                    aria-label={`Quantity of ${name}`}
                    className="min-w-8 text-center"
                  >
                    {quantity}
                  </output>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${name}`}
                    onClick={() => setQuantity(temple.id, itemId, quantity + 1)}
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
                  <p className="font-semibold">
                    {formatRupees(price * quantity)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xl font-bold">
            Total: {formatRupees(cartTotal(lines))}
          </p>
          <section
            aria-labelledby="collection-details"
            onChange={() => setDetailsValid(false)}
            className="space-y-4"
          >
            <h2 id="collection-details" className="text-xl font-bold">
              Collection details
            </h2>
            <OrderForm
              templeId={temple.id}
              onSubmit={() => setDetailsValid(true)}
            />
            <p role="status">
              {detailsValid &&
                "Your details are valid. No order has been placed yet."}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
