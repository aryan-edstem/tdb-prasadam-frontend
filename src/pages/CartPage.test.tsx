import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, expect, test } from "vitest";
import App from "../App";
import { items } from "../api/seed";
import { useCartStore } from "../cartStore";
import CartPage from "./CartPage";

const [aravana, appam] = items;
const pongalaPayasam = items.find(({ templeId }) => templeId === "attukal")!;

async function openCart(templeId = "sabarimala") {
  render(
    <MemoryRouter initialEntries={[`/cart?temple=${templeId}`]}>
      <QueryClientProvider client={new QueryClient()}>
        <CartPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  await screen.findByRole("link", { name: "Back to items" }, { timeout: 2000 });
}

const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ linesByTemple: {} });
});

test("adding two Aravana and one Appam from the items page totals ₹250", async () => {
  render(
    <MemoryRouter initialEntries={["/?temple=sabarimala"]}>
      <QueryClientProvider client={new QueryClient()}>
        <App />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  const addAravana = await screen.findByRole(
    "button",
    { name: "Add to cart: Aravana" },
    { timeout: 3000 },
  );
  await userEvent.click(addAravana);
  await userEvent.click(addAravana);
  await click("Add to cart: Appam");
  expect(screen.getByText("2 in cart")).toBeVisible();

  await userEvent.click(screen.getByRole("link", { name: "Cart" }));
  expect(await screen.findByText("₹200")).toBeVisible();
  expect(screen.getByText("Total: ₹250")).toBeVisible();
});

test("changing quantities and removing items updates the total", async () => {
  useCartStore.getState().addItem(aravana);
  useCartStore.getState().addItem(appam);
  await openCart();

  await click("Increase quantity of Aravana");
  expect(screen.getByText("Total: ₹250")).toBeVisible();
  await click("Decrease quantity of Aravana");
  expect(screen.getByText("Total: ₹150")).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Decrease quantity of Aravana" }),
  ).toHaveAttribute("aria-disabled", "true");
  await click("Remove Aravana");
  expect(screen.getByText("Total: ₹50")).toBeVisible();
  await click("Remove Appam");
  expect(screen.getByText("Your cart is empty.")).toBeVisible();
});

test.each([0, -1, 1.5])("a quantity of %s is ignored", (quantity) => {
  const { addItem, setQuantity } = useCartStore.getState();
  addItem(aravana);
  setQuantity("sabarimala", aravana.id, quantity);
  expect(useCartStore.getState().linesByTemple.sabarimala[0].quantity).toBe(1);
});

test("each temple keeps its own cart", async () => {
  useCartStore.getState().addItem(aravana);
  useCartStore.getState().addItem(pongalaPayasam);

  await openCart("attukal");
  expect(screen.getByText("Total: ₹80")).toBeVisible();
  expect(screen.queryByText("Aravana")).not.toBeInTheDocument();
  cleanup();

  await openCart("sabarimala");
  expect(screen.getByText("Total: ₹100")).toBeVisible();
});

test("the cart is restored from storage", async () => {
  useCartStore.getState().addItem(aravana);
  const saved = localStorage.getItem("prasadam-cart")!;
  useCartStore.setState({ linesByTemple: {} });
  localStorage.setItem("prasadam-cart", saved);
  await useCartStore.persist.rehydrate();

  await openCart();
  expect(screen.getByText("Total: ₹100")).toBeVisible();
});

test.each([
  "not json",
  '{"state":{"linesByTemple":{"sabarimala":[{"itemId":"item-1","quantity":-2}]}},"version":0}',
])("unreadable saved cart %s starts empty", async (saved) => {
  localStorage.setItem("prasadam-cart", saved);
  await useCartStore.persist.rehydrate();

  await openCart();
  expect(screen.getByText("Your cart is empty.")).toBeVisible();
});
