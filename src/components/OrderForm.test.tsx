import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { addDays, format } from "date-fns";
import { afterEach, expect, test, vi } from "vitest";
import { setFailureRate } from "../api/mockApi";
import OrderForm from "./OrderForm";

function dateFromToday(days: number) {
  return format(addDays(new Date(), days), "yyyy-MM-dd");
}

function renderForm(
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) {
  const onSubmit = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <OrderForm templeId="sabarimala" isSending={false} onSubmit={onSubmit} />
    </QueryClientProvider>,
  );
  return onSubmit;
}

async function fillForm(changes: Record<string, string> = {}) {
  await screen.findByRole("option", { name: "Pamba" }, { timeout: 2000 });
  const values = {
    Name: "Anjali Nair",
    "Phone number": "9000000001",
    "Collection counter": "sabarimala-pamba",
    "Collection date": dateFromToday(0),
    ...changes,
  };
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

const submit = () =>
  userEvent.click(screen.getByRole("button", { name: "Place order" }));

afterEach(() => {
  setFailureRate(0);
  vi.useRealTimers();
});

test("an empty form shows a message for each field and focuses the first", async () => {
  const onSubmit = renderForm();
  await submit();

  expect(await screen.findByText("Enter your name.")).toBeVisible();
  expect(screen.getByLabelText("Name")).toHaveFocus();
  for (const [label, message] of [
    ["Name", /enter your name/i],
    ["Phone number", /10-digit mobile number/i],
    ["Collection counter", /choose a collection counter/i],
    ["Collection date", /choose a collection date/i],
  ] as const) {
    const field = screen.getByLabelText(label);
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription(message);
  }
  expect(onSubmit).not.toHaveBeenCalled();
});

test.each([
  ["Name", "   ", /enter your name/i],
  ["Phone number", "5000000001", /10-digit mobile number/i],
  ["Phone number", "900000000", /10-digit mobile number/i],
  ["Collection counter", "", /choose a collection counter/i],
  ["Collection date", dateFromToday(-1), /can't be in the past/i],
  ["Collection date", dateFromToday(31), /within the next 30 days/i],
])("%s rejects %j", async (label, value, message) => {
  const onSubmit = renderForm();
  await fillForm({ [label]: value });
  await submit();

  expect(await screen.findByText(message)).toBeVisible();
  expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
  expect(screen.getByLabelText(label)).toHaveFocus();
  expect(onSubmit).not.toHaveBeenCalled();
});

test.each([dateFromToday(0), dateFromToday(30)])(
  "submits trimmed values for %s",
  async (collectionDate) => {
    const onSubmit = renderForm();
    await fillForm({
      Name: " Anjali Nair ",
      "Collection date": collectionDate,
    });
    await submit();

    await vi.waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        devoteeName: "Anjali Nair",
        phone: "9000000001",
        counterId: "sabarimala-pamba",
        collectionDate,
      }),
    );
  },
);

test("the past is judged by the local date", async () => {
  renderForm();
  await fillForm();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2030, 0, 2, 0, 30) });
  fireEvent.change(screen.getByLabelText("Collection date"), {
    target: { value: "2030-01-01" },
  });
  await submit();
  expect(await screen.findByText(/can't be in the past/i)).toBeVisible();
});

test("retrying the counters keeps the entered values", async () => {
  setFailureRate(1);
  renderForm();
  await userEvent.type(screen.getByLabelText("Name"), "Anjali Nair");
  const retry = await screen.findByRole(
    "button",
    { name: "Try again" },
    { timeout: 2000 },
  );
  setFailureRate(0);
  await userEvent.click(retry);

  expect(
    await screen.findByRole("option", { name: "Pamba" }, { timeout: 2000 }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Name")).toHaveValue("Anjali Nair");
});

test("a failed refresh keeps the loaded counters without an error", async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient.setQueryData(
    ["counters", "sabarimala"],
    [{ id: "sabarimala-pamba", templeId: "sabarimala", name: "Pamba" }],
    { updatedAt: 0 },
  );
  setFailureRate(1);
  renderForm(queryClient);

  await vi.waitFor(
    () =>
      expect(
        queryClient.getQueryState(["counters", "sabarimala"])?.status,
      ).toBe("error"),
    { timeout: 2000 },
  );
  expect(screen.getByRole("option", { name: "Pamba" })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
