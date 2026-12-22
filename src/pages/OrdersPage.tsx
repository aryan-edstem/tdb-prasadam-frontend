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
  "mt-1.5 block min-h-11 w-full min-w-0 rounded-lg border border-control bg-white px-3 font-normal shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const statusStyles =
  "not-empty:rounded-xl not-empty:border not-empty:border-dashed not-empty:border-line not-empty:bg-white not-empty:px-4 not-empty:py-8 text-center text-stone-700";
const buttonStyles =
  "min-h-11 rounded-lg border border-control bg-white px-4 font-semibold text-brand shadow-sm transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-disabled:cursor-not-allowed aria-disabled:bg-stone-100 aria-disabled:text-stone-600 aria-disabled:shadow-none";

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState<FilterDraft>({});
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [cancelledOrderId, setCancelledOrderId] = useState("");

  const search = searchParams.toString();
  const [previousSearch, setPreviousSearch] = useState(search);
  if (search !== previousSearch) {
    setPreviousSearch(search);
    setCancelledOrderId("");
  }

  const query = readQuery(searchParams);
  const { data, error, isLoadingError, isPending, isPlaceholderData, refetch } =
    useQuery({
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
    if (isLoadingError && document.activeElement === document.body) {
      document.querySelector("main")?.focus();
    }
  }, [isLoadingError]);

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
    const temple = searchParams.get("temple");
    setSearchParams(temple ? { temple } : {}, { replace: true });
  }

  return (
    <div className="space-y-6">
      <title>Orders | Prasadam Pre-order</title>
      <h1
        id="page-title"
        className="text-3xl font-bold tracking-tight text-brand"
      >
        Orders
      </h1>

      <form
        role="search"
        aria-label="Filter orders"
        onSubmit={(event) => event.preventDefault()}
        className="grid items-end gap-4 sm:grid-cols-4"
      >
        <label className="min-w-0 font-medium">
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
        <label className="min-w-0 font-medium">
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
        <label className="min-w-0 font-medium">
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
          className={buttonStyles}
        >
          Clear filters
        </button>
      </form>

      <p
        role="status"
        className={data?.orders.length ? "text-stone-700" : statusStyles}
      >
        {isLoading && "Loading orders…"}
        {!isLoading &&
          data &&
          (data.totalCount === 0
            ? "No orders found."
            : `${data.totalCount} ${data.totalCount === 1 ? "order" : "orders"} found`)}
      </p>

      <p role="status" className="sr-only">
        {cancelledOrderId && `${cancelledOrderId} has been cancelled.`}
      </p>

      {isLoadingError && (
        <ErrorMessage message={error.message} onRetry={() => void refetch()} />
      )}

      {data && data.orders.length > 0 && (
        <>
          <ul aria-label="Orders" aria-busy={isLoading} className="space-y-4">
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
            className="flex items-center justify-between gap-2"
          >
            <button
              type="button"
              aria-disabled={query.page <= 1}
              onClick={() => {
                if (query.page > 1) goToPage(query.page - 1);
              }}
              className={buttonStyles}
            >
              Previous
            </button>
            <span className="font-medium">
              Page {query.page} of {pageCount}
            </span>
            <button
              type="button"
              aria-disabled={query.page >= pageCount}
              onClick={() => {
                if (query.page < pageCount) goToPage(query.page + 1);
              }}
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
          onCancelled={() => {
            setCancelledOrderId(orderToCancel.id);
            document.getElementById(orderToCancel.id)?.focus();
          }}
          onClose={() => {
            if (!document.getElementById(orderToCancel.id)) {
              document.querySelector("main")?.focus();
            }
            setOrderToCancel(null);
          }}
        />
      )}
    </div>
  );
}
