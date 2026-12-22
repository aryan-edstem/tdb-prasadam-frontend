import type { MouseEvent } from "react";

type ErrorMessageProps = {
  message: string;
  onRetry: () => void;
};

export default function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  function retry(event: MouseEvent<HTMLButtonElement>) {
    event.currentTarget.closest("main")?.focus();
    onRetry();
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-l-4 border-red-700 bg-red-50 p-4 text-red-900"
    >
      <p>{message}</p>
      <button
        type="button"
        onClick={retry}
        className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Try again
      </button>
    </div>
  );
}
