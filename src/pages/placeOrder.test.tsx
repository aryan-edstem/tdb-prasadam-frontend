import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { format } from "date-fns";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import * as mockApi from "../api/mockApi";
import { items } from "../api/seed";
import { useCartStore } from "../cartStore";

const [aravana, appam] = items;
const pongalaPayasam = items.find(({ templeId }) => templeId === "attukal")!;
const slowApi = { timeout: 5000 };
const formValues = {
  Name: "Anjali Nair",
  "Phone number": "9000000001",
  "Collection counter": "sabarimala-pamba",
  "Collection date": format(new Date(), "yyyy-MM-dd"),
};

const createOrder = vi.spyOn(mockApi, "createOrder");
const placeOrderButton = () =>
  screen.getByRole("button", { name: "Place order" });
const requestIds = () =>
  createOrder.mock.calls.map(([{ requestId }]) => requestId);
const countOrders = async () =>
  (await mockApi.getOrders({ page: 1, pageSize: 1 })).totalCount;

function holdNextOrder() {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  createOrder.mockImplementationOnce(async (request) => {
    await held;
    return createOrder(request);
  });
  return release;
}

async function fillForm() {
  await screen.findByRole("option", { name: "Pamba" }, slowApi);
  for (const [label, value] of Object.entries(formValues)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

async function openFilledCart() {
  render(
    <MemoryRouter initialEntries={["/cart?temple=sabarimala"]}>
      <QueryClientProvider client={new QueryClient()}>
        <App />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  await screen.findByRole("form", { name: "Order details" }, slowApi);
  await fillForm();
}

async function failToPlaceOrder() {
  mockApi.setFailureRate(1);
  await userEvent.click(placeOrderButton());
  expect(await screen.findByRole("alert", {}, slowApi)).toHaveTextContent(
    "Network error. Please try again.",
  );
  mockApi.setFailureRate(0);
}

const findConfirmation = () =>
  screen.findByRole("heading", { name: "Order placed" }, slowApi);

beforeEach(() => {
  createOrder.mockClear();
  vi.spyOn(Math, "random").mockReturnValue(0);
  localStorage.clear();
  useCartStore.setState({ linesByTemple: {} });
  const { addItem } = useCartStore.getState();
  addItem(aravana);
  addItem(aravana);
  addItem(appam);
  addItem(pongalaPayasam);
});

afterEach(() => {
  mockApi.setFailureRate(0);
  onlineManager.setOnline(true);
});

test("submitting twice in the same tick creates one order", async () => {
  const before = await countOrders();
  await openFilledCart();
  fireEvent.click(placeOrderButton());
  fireEvent.click(placeOrderButton());
  await findConfirmation();
  expect(createOrder).toHaveBeenCalledTimes(1);
  expect(await countOrders()).toBe(before + 1);
});

test("pressing Enter twice creates one order", async () => {
  await openFilledCart();
  await userEvent.type(screen.getByLabelText("Name"), "{Enter}{Enter}");
  await findConfirmation();
  expect(createOrder).toHaveBeenCalledTimes(1);
});

test("the order is locked while it is sent", async () => {
  const releaseOrder = holdNextOrder();
  await openFilledCart();
  await userEvent.dblClick(placeOrderButton());
  const sending = await screen.findByRole("button", { name: "Placing order…" });
  await userEvent.click(sending);
  expect(screen.getByLabelText("Name")).toBeDisabled();
  for (const name of [
    "Increase quantity of Aravana",
    "Decrease quantity of Aravana",
    "Remove Aravana",
  ]) {
    expect(screen.getByRole("button", { name })).toBeDisabled();
  }
  expect(createOrder).toHaveBeenCalledTimes(1);
  releaseOrder();
  await findConfirmation();
});

test("the confirmation shows the order and only its temple's cart is emptied", async () => {
  await openFilledCart();
  await userEvent.click(placeOrderButton());

  expect(await findConfirmation()).toHaveFocus();
  const order = await createOrder.mock.results[0].value;
  expect(screen.getByText(order.id)).toBeVisible();
  expect(screen.getByText("Pamba")).toBeVisible();
  expect(screen.getByText("₹250")).toBeVisible();

  const { linesByTemple } = useCartStore.getState();
  expect(linesByTemple.sabarimala).toEqual([]);
  expect(linesByTemple.attukal).toHaveLength(1);
});

test("an order submitted while offline is sent instead of waiting", async () => {
  await openFilledCart();
  onlineManager.setOnline(false);
  await userEvent.click(placeOrderButton());
  expect(await findConfirmation()).toBeVisible();
});

test("a failure keeps the cart and form, and the retry reuses the request", async () => {
  const before = await countOrders();
  await openFilledCart();
  const cart = useCartStore.getState().linesByTemple;
  await failToPlaceOrder();

  expect(useCartStore.getState().linesByTemple).toEqual(cart);
  for (const [label, value] of Object.entries(formValues)) {
    expect(screen.getByLabelText(label)).toHaveValue(value);
  }
  expect(placeOrderButton()).toHaveFocus();
  expect(await countOrders()).toBe(before);

  await userEvent.click(placeOrderButton());
  await findConfirmation();
  expect(await countOrders()).toBe(before + 1);
  const [first, second] = requestIds();
  expect(second).toBe(first);
});

test.each([
  [
    "cart",
    () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Increase quantity of Appam" }),
      ),
  ],
  [
    "form",
    () =>
      fireEvent.change(screen.getByLabelText("Name"), {
        target: { value: "Rahul Menon" },
      }),
  ],
])("changing the %s after a failure sends a new request", async (_, change) => {
  await openFilledCart();
  await failToPlaceOrder();
  change();
  await userEvent.click(placeOrderButton());
  await findConfirmation();
  const [first, second] = requestIds();
  expect(second).not.toBe(first);
});

test("the same order can be placed again after a success", async () => {
  await openFilledCart();
  await userEvent.click(placeOrderButton());
  await findConfirmation();

  await userEvent.click(screen.getByRole("link", { name: "Back to items" }));
  for (const name of ["Aravana", "Aravana", "Appam"]) {
    await userEvent.click(
      await screen.findByRole(
        "button",
        { name: `Add to cart: ${name}` },
        slowApi,
      ),
    );
  }
  await userEvent.click(screen.getByRole("link", { name: "Cart" }));
  await screen.findByRole("form", { name: "Order details" }, slowApi);
  await fillForm();
  await userEvent.click(placeOrderButton());
  await findConfirmation();
  const [first, second] = requestIds();
  expect(second).not.toBe(first);
});

test("items added while the order is sent stay in the cart", async () => {
  const releaseOrder = holdNextOrder();
  await openFilledCart();
  await userEvent.click(placeOrderButton());
  await waitFor(() => expect(createOrder).toHaveBeenCalled());
  await userEvent.click(screen.getByRole("link", { name: "Items" }));
  useCartStore.getState().addItem(appam);
  releaseOrder();

  await waitFor(
    () =>
      expect(useCartStore.getState().linesByTemple.sabarimala).toEqual([
        expect.objectContaining({ itemId: appam.id, quantity: 1 }),
      ]),
    slowApi,
  );
});
