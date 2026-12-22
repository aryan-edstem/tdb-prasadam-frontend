import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { useEffect, useRef, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { getCounters } from "../api/mockApi";
import ErrorMessage from "./ErrorMessage";

const MAX_DAYS_AHEAD = 30;

function dateFromToday(days: number): string {
  return format(addDays(new Date(), days), "yyyy-MM-dd");
}

const orderFormSchema = z.object({
  devoteeName: z.string().trim().min(1, "Enter your name."),
  phone: z
    .string()
    .trim()
    .regex(
      /^[6-9]\d{9}$/,
      "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.",
    ),
  counterId: z.string().min(1, "Choose a collection counter."),
  collectionDate: z
    .string()
    .min(1, "Choose a collection date.")
    .refine((date) => date >= dateFromToday(0), {
      error: "Collection date can't be in the past.",
    })
    .refine((date) => date <= dateFromToday(MAX_DAYS_AHEAD), {
      error: `Choose a date within the next ${MAX_DAYS_AHEAD} days.`,
    }),
});

export type OrderFormValues = z.infer<typeof orderFormSchema>;

type OrderFormProps = {
  templeId: string;
  isSending: boolean;
  errorMessage?: string;
  onSubmit: (values: OrderFormValues) => void;
};

type FieldProps = {
  name: keyof OrderFormValues;
  label: string;
  error?: string;
  children: ReactNode;
};

function Field({ name, label, error, children }: FieldProps) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={name} className="font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default function OrderForm({
  templeId,
  isSending,
  errorMessage,
  onSubmit,
}: OrderFormProps) {
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const counters = useQuery({
    queryKey: ["counters", templeId],
    queryFn: () => getCounters(templeId),
  });
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      devoteeName: "",
      phone: "",
      counterId: "",
      collectionDate: "",
    },
  });

  const errorCount = Object.keys(errors).length;

  useEffect(() => {
    if (errorMessage) submitButtonRef.current?.focus();
  }, [errorMessage]);

  const controlProps = (name: keyof OrderFormValues) => ({
    ...register(name),
    id: name,
    required: true,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    className:
      "min-h-11 w-full rounded-lg border border-control bg-white px-3 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-600 disabled:shadow-none",
  });

  return (
    <form
      noValidate
      aria-label="Order details"
      onSubmit={handleSubmit((values) => onSubmit(values))}
      className="grid gap-4"
    >
      <p role="status" className="sr-only">
        {errorCount > 0 &&
          `${errorCount} ${errorCount === 1 ? "field needs" : "fields need"} correcting.`}
      </p>
      <fieldset disabled={isSending} className="grid min-w-0 gap-4">
        <Field
          name="devoteeName"
          label="Name"
          error={errors.devoteeName?.message}
        >
          <input
            type="text"
            autoComplete="name"
            {...controlProps("devoteeName")}
          />
        </Field>
        <Field name="phone" label="Phone number" error={errors.phone?.message}>
          <input
            type="tel"
            autoComplete="tel-national"
            {...controlProps("phone")}
          />
        </Field>
        <Field
          name="counterId"
          label="Collection counter"
          error={errors.counterId?.message}
        >
          <select {...controlProps("counterId")}>
            <option value="">
              {counters.isPending ? "Loading counters…" : "Choose a counter"}
            </option>
            {counters.data?.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        {counters.isLoadingError && (
          <ErrorMessage
            message="Could not load the collection counters."
            onRetry={() => {
              setFocus("counterId");
              void counters.refetch();
            }}
          />
        )}
        <Field
          name="collectionDate"
          label="Collection date"
          error={errors.collectionDate?.message}
        >
          <input
            type="date"
            min={dateFromToday(0)}
            max={dateFromToday(MAX_DAYS_AHEAD)}
            {...controlProps("collectionDate")}
          />
        </Field>
      </fieldset>
      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-l-4 border-red-700 bg-red-50 p-4 text-red-900"
        >
          {errorMessage}
        </p>
      )}
      <button
        ref={submitButtonRef}
        type="submit"
        aria-disabled={isSending}
        className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-disabled:cursor-not-allowed aria-disabled:bg-stone-600 aria-disabled:shadow-none"
      >
        {isSending ? "Placing order…" : "Place order"}
      </button>
    </form>
  );
}
