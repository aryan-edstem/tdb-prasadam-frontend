import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { cancelOrder } from "../api/mockApi";
import type { Order, OrdersPage } from "../api/types";

type CancelOrderDialogProps = {
  order: Order;
  onCancelled: () => void;
  onClose: () => void;
};

export default function CancelOrderDialog({
  order,
  onCancelled,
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
      onCancelled();
    },
  });

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  let confirmLabel = "Yes, cancel order";
  if (cancellation.isPending) confirmLabel = "Cancelling…";
  if (cancellation.isError) confirmLabel = "Try again";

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
        <p
          role="alert"
          className="rounded-xl border border-l-4 border-red-700 bg-red-50 p-4 text-red-900"
        >
          {cancellation.error.message}
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          disabled={cancellation.isPending}
          onClick={() => dialogRef.current?.close()}
          className="min-h-11 rounded-lg border border-control bg-white px-4 font-semibold text-brand shadow-sm transition-colors enabled:hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-600 disabled:shadow-none"
        >
          Keep order
        </button>
        <button
          type="button"
          aria-disabled={cancellation.isPending}
          onClick={() => {
            if (!cancellation.isPending) cancellation.mutate();
          }}
          className="min-h-11 rounded-lg bg-red-700 px-4 font-semibold text-white shadow-sm transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 aria-disabled:cursor-not-allowed aria-disabled:bg-stone-600 aria-disabled:shadow-none"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
