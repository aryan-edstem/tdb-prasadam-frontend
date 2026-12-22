import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import type { ReactNode } from "react";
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
    <div className="grid gap-1">
      <label htmlFor={name} className="font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default function OrderForm({ templeId, onSubmit }: OrderFormProps) {
  const counters = useQuery({
    queryKey: ["counters", templeId],
    queryFn: () => getCounters(templeId),
  });
  const {
    register,
    handleSubmit,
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

  const controlProps = (name: keyof OrderFormValues) => ({
    ...register(name),
    id: name,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    className:
      "min-h-11 w-full rounded-md border border-stone-500 bg-white px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800 aria-invalid:border-red-700",
  });

  return (
    <form
      noValidate
      aria-label="Order details"
      onSubmit={handleSubmit((values) => onSubmit(values))}
      className="grid max-w-md gap-4"
    >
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
      {counters.isError && (
        <ErrorMessage
          message="Could not load the collection counters."
          onRetry={() => counters.refetch()}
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
      <button
        type="submit"
        className="min-h-11 rounded-md bg-amber-800 px-4 font-medium text-white hover:bg-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
      >
        Review order
      </button>
    </form>
  );
}
