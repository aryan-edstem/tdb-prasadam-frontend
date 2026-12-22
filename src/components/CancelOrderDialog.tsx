import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { cancelOrder } from "../api/mockApi";
import type { Order, OrdersPage } from "../api/types";
import ErrorMessage from "./ErrorMessage";

type CancelOrderDialogProps = {
  order: Order;
  onClose: () => void;
};

export default function CancelOrderDialog({
  order,
  onClose,
}: CancelOrderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();

  const cancellation = useMutation({
    mutationFn: () => cancelOrder(order.id),
    networkMode: "always",
    onSuccess: (cancelledOrder) => {
      queryClient.setQueriesData<OrdersPage>(
        { queryKey: ["orders"] },
        (cachedPage) =>
          cachedPage && {
            ...cachedPage,
            orders: cachedPage.orders.map((cachedOrder) =>
              cachedOrder.id === cancelledOrder.id
                ? cancelledOrder
                : cachedOrder,
            ),
          },
      );
      dialogRef.current?.close();
    },
  });

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-order-title"
      onClose={onClose}
      closedby={cancellation.isPending ? "none" : "closerequest"}
      onCancel={(event) => {
        if (cancellation.isPending) event.preventDefault();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border-t-4 border-accent bg-white p-6 text-stone-900 shadow-md backdrop:bg-black/50"
    >
      <h2 id="cancel-order-title" className="text-xl font-bold text-brand">
        Cancel {order.id}?
      </h2>
      <p className="my-4">
        This cancels the order for {order.devoteeName}. It cannot be undone.
      </p>
      {cancellation.isError && (
        <ErrorMessage
          message={cancellation.error.message}
          onRetry={() => cancellation.mutate()}
        />
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          disabled={cancellation.isPending}
          onClick={() => dialogRef.current?.close()}
          className="min-h-11 rounded-lg border border-control bg-white px-4 font-semibold text-brand shadow-sm transition-colors enabled:hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
        >
          Keep order
        </button>
        {!cancellation.isError && (
          <button
            type="button"
            disabled={cancellation.isPending}
            onClick={() => cancellation.mutate()}
            className="min-h-11 rounded-lg bg-red-700 px-4 font-semibold text-white shadow-sm transition-colors enabled:hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
          >
            {cancellation.isPending ? "Cancelling…" : "Yes, cancel order"}
          </button>
        )}
      </div>
    </dialog>
  );
}
