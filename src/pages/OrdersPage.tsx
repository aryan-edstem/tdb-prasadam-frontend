import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { format, isValid, parseISO } from "date-fns";
import { startTransition, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { getOrders } from "../api/mockApi";
import type { Order, OrdersQuery, OrderStatus } from "../api/types";
import CancelOrderDialog from "../components/CancelOrderDialog";
import ErrorMessage from "../components/ErrorMessage";
import OrderCard from "../components/OrderCard";

const PAGE_SIZE = 10;
const FILTER_DELAY_MS = 300;
const statuses: OrderStatus[] = ["placed", "collected", "cancelled"];

type FilterDraft = { date?: string; status?: string; phone?: string };

function keepDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function isCalendarDate(value: string): boolean {
  const date = parseISO(value);
  return isValid(date) && format(date, "yyyy-MM-dd") === value;
}

function readQuery(searchParams: URLSearchParams): OrdersQuery {
  const date = searchParams.get("date") ?? "";
  const page = Number(searchParams.get("page"));
  return {
    collectionDate: isCalendarDate(date) ? date : undefined,
    status: statuses.find((status) => status === searchParams.get("status")),
    phone: keepDigits(searchParams.get("phone") ?? "") || undefined,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZE,
  };
}

const fieldStyles =
  "mt-1 block min-h-11 w-full min-w-0 rounded border border-stone-400 bg-white px-3";
const buttonStyles =
  "min-h-11 rounded border border-stone-400 bg-white px-4 font-medium disabled:opacity-50";

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState<FilterDraft>({});
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);

  const query = readQuery(searchParams);
  const { data, error, isPending, isPlaceholderData, refetch } = useQuery({
    queryKey: ["orders", query],
    queryFn: () => getOrders(query),
    placeholderData: keepPreviousData,
  });

  const pageCount = Math.max(1, Math.ceil((data?.totalCount ?? 0) / PAGE_SIZE));
  const isPastLastPage =
    data !== undefined && !isPlaceholderData && query.page > pageCount;
  const isLoading = isPending || isPlaceholderData || isPastLastPage;

  const phone = draft.phone ?? query.phone ?? "";
  const date = draft.date ?? query.collectionDate ?? "";
  const status = draft.status ?? query.status ?? "";
  const hasFilters = Boolean(phone || date || status);

  const goToPage = useCallback(
    (page: number, options?: { replace: boolean }) => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("page", String(page));
      setSearchParams(nextParams, options);
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    if (isPastLastPage) goToPage(pageCount, { replace: true });
  }, [isPastLastPage, pageCount, goToPage]);

  useEffect(() => {
    const changes = Object.entries(draft);
    if (changes.length === 0) return;

    const timer = setTimeout(() => {
      const nextParams = new URLSearchParams(searchParams);
      for (const [name, value] of changes) {
        if (value) nextParams.set(name, value);
        else nextParams.delete(name);
      }
      startTransition(() => {
        if (nextParams.toString() !== searchParams.toString()) {
          nextParams.delete("page");
          setSearchParams(nextParams, { replace: true });
        }
        setDraft({});
      });
    }, FILTER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, searchParams, setSearchParams]);

  function clearFilters() {
    if (!hasFilters) return;
    setDraft({ date: "", status: "", phone: "" });
    setSearchParams({}, { replace: true });
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Orders</h1>

      <form
        role="search"
        aria-label="Filter orders"
        onSubmit={(event) => event.preventDefault()}
        className="my-4 grid items-end gap-4 sm:grid-cols-4"
      >
        <label className="min-w-0">
          Phone number
          <input
            type="tel"
            name="phone"
            value={phone}
            onChange={(event) =>
              setDraft({ ...draft, phone: keepDigits(event.target.value) })
            }
            className={fieldStyles}
          />
        </label>
        <label className="min-w-0">
          Collection date
          <input
            type="date"
            name="date"
            value={date}
            onChange={(event) =>
              setDraft({ ...draft, date: event.target.value })
            }
            className={fieldStyles}
          />
        </label>
        <label className="min-w-0">
          Status
          <select
            name="status"
            value={status}
            onChange={(event) =>
              setDraft({ ...draft, status: event.target.value })
            }
            className={`${fieldStyles} capitalize`}
          >
            <option value="">All statuses</option>
            {statuses.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-disabled={!hasFilters}
          onClick={clearFilters}
          className={`${buttonStyles} aria-disabled:opacity-50`}
        >
          Clear filters
        </button>
      </form>

      <p role="status" className="mb-4 text-stone-600">
        {isLoading && "Loading orders…"}
        {!isLoading &&
          data &&
          (data.totalCount === 0
            ? "No orders found."
            : `${data.totalCount} ${data.totalCount === 1 ? "order" : "orders"} found`)}
      </p>

      {error && (
        <ErrorMessage message={error.message} onRetry={() => void refetch()} />
      )}

      {data && data.orders.length > 0 && (
        <>
          <ul
            aria-label="Orders"
            aria-busy={isLoading}
            className={`space-y-4 ${isLoading ? "opacity-50" : ""}`}
          >
            {data.orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onCancel={() => setOrderToCancel(order)}
              />
            ))}
          </ul>
          <nav
            aria-label="Pages"
            className="mt-4 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              disabled={query.page <= 1}
              onClick={() => goToPage(query.page - 1)}
              className={buttonStyles}
            >
              Previous
            </button>
            <span>
              Page {query.page} of {pageCount}
            </span>
            <button
              type="button"
              disabled={query.page >= pageCount}
              onClick={() => goToPage(query.page + 1)}
              className={buttonStyles}
            >
              Next
            </button>
          </nav>
        </>
      )}

      {orderToCancel && (
        <CancelOrderDialog
          order={orderToCancel}
          onClose={() => setOrderToCancel(null)}
        />
      )}
    </>
  );
}
