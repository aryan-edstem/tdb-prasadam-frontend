import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { format } from "date-fns";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { axe } from "vitest-axe";
import App from "../App";
import * as api from "../api/mockApi";
import { items } from "../api/seed";
import { useCartStore } from "../cartStore";

const [aravana] = items;

function renderApp(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <App />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

async function tabTo(user: ReturnType<typeof userEvent.setup>, name: string) {
  for (let presses = 0; presses < 30; presses++) {
    await user.tab();
    const focused = document.activeElement;
    if (
      focused === screen.queryByLabelText(name) ||
      focused === screen.queryByRole("button", { name }) ||
      focused === screen.queryByRole("link", { name })
    )
      return;
  }
  throw new Error(`Tab never reached "${name}"`);
}

function changeFocusedSelect(value: string) {
  expect(document.activeElement).toBeInstanceOf(HTMLSelectElement);
  fireEvent.change(document.activeElement!, { target: { value } });
}

async function expectNoViolations() {
  const { violations } = await axe(document.body);
  expect(violations).toEqual([]);
}

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  api.setFailureRate(0);
  localStorage.clear();
  useCartStore.setState({ linesByTemple: {} });
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("an order can be placed with the keyboard alone", async () => {
  const user = renderApp("/");
  await screen.findByText("Aravana");

  await tabTo(user, "Temple");
  changeFocusedSelect("attukal");
  await screen.findByText("Mandaputtu");
  await tabTo(user, "Search items");
  await user.keyboard("pongala");
  expect(screen.getByText("Showing 1 of 7 items")).toBeVisible();
  await tabTo(user, "Add to cart: Pongala Payasam");
  await user.keyboard("{Enter}");
  expect(screen.getByText("1 in cart")).toBeVisible();

  await user.tab({ shift: true });
  await user.tab({ shift: true });
  await user.tab({ shift: true });
  await user.tab({ shift: true });
  expect(screen.getByRole("link", { name: "Cart" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("main")).toHaveFocus();
  expect(screen.getByRole("main")).toHaveAccessibleName("Your Attukal cart");
  await waitFor(() =>
    expect(document.title).toBe("Your Attukal cart | Prasadam Pre-order"),
  );

  await tabTo(user, "Increase quantity of Pongala Payasam");
  await user.keyboard("{Enter} ");
  expect(screen.getByText("Total: ₹240")).toBeVisible();
  await user.tab({ shift: true });
  await user.keyboard("{Enter}{Enter}{Enter}");
  expect(screen.getByText("Total: ₹80")).toBeVisible();
  expect(
    screen.getByRole("button", {
      name: "Decrease quantity of Pongala Payasam",
    }),
  ).toHaveFocus();

  await screen.findByRole("option", { name: "East Gate" });
  await tabTo(user, "Name");
  await user.keyboard("Anjali Nair");
  await tabTo(user, "Phone number");
  await user.keyboard("9000000001");
  await tabTo(user, "Collection counter");
  changeFocusedSelect("attukal-east");
  await tabTo(user, "Collection date");
  await user.keyboard(format(new Date(), "yyyy-MM-dd"));
  await tabTo(user, "Place order");
  await user.keyboard("{Enter}");

  expect(
    await screen.findByRole("heading", { name: "Order placed" }),
  ).toHaveFocus();
  await waitFor(() =>
    expect(document.title).toBe("Order placed | Prasadam Pre-order"),
  );
  await expectNoViolations();
});

test("the items page has no accessibility violations", async () => {
  renderApp("/");
  await screen.findByText("Aravana");
  await expectNoViolations();
});

test("the cart and its form have no accessibility violations", async () => {
  useCartStore.getState().addItem(aravana);
  const user = renderApp("/cart");
  await screen.findByRole("option", { name: "Pamba" });
  await expectNoViolations();

  await user.click(screen.getByRole("button", { name: "Place order" }));
  expect(await screen.findByText("4 fields need correcting.")).toHaveRole(
    "status",
  );
  expect(screen.getByLabelText("Name")).toHaveFocus();
  await expectNoViolations();
});

test("the orders page and cancel dialog have no accessibility violations", async () => {
  const user = renderApp("/orders?status=placed");
  const [cancelButton] = await screen.findAllByRole("button", {
    name: /^Cancel order/,
  });
  await expectNoViolations();
  await user.click(cancelButton);
  await expectNoViolations();
});

test.each([
  ["/", "Prasadam items"],
  ["/cart", "Your cart"],
  ["/orders", "Orders"],
])(
  "retrying a failed load on %s moves focus to the page",
  async (url, name) => {
    api.setFailureRate(1);
    const user = renderApp(url);
    const retry = await screen.findByRole("button", { name: "Try again" });
    await waitFor(() =>
      expect(screen.getByRole("main")).toHaveAccessibleName(name),
    );

    api.setFailureRate(0);
    await user.click(retry);
    await waitFor(() => expect(retry).not.toBeInTheDocument());
    expect(screen.getByRole("main")).toHaveFocus();
  },
);

test("retrying the counters moves focus to the counter field", async () => {
  vi.mocked(Math.random).mockReturnValue(0.9);
  useCartStore.getState().addItem(aravana);
  const user = renderApp("/cart");
  await screen.findByLabelText("Collection counter");
  api.setFailureRate(1);
  const retry = await screen.findByRole("button", { name: "Try again" });

  api.setFailureRate(0);
  await user.click(retry);
  await screen.findByRole("option", { name: "Pamba" });
  expect(screen.getByLabelText("Collection counter")).toHaveFocus();
});

test("cancelling keeps focus through a failure and announces the result", async () => {
  const user = renderApp("/orders?status=placed");
  const [cancelButton] = await screen.findAllByRole("button", {
    name: /^Cancel order/,
  });
  const orderId = cancelButton
    .getAttribute("aria-label")!
    .replace("Cancel order ", "");
  await user.click(cancelButton);

  api.setFailureRate(1);
  const confirm = screen.getByRole("button", { name: "Yes, cancel order" });
  await user.click(confirm);
  await screen.findByRole("alert");
  expect(confirm).toHaveAccessibleName("Try again");
  expect(confirm).toHaveFocus();

  api.setFailureRate(0);
  await user.keyboard("{Enter}");
  expect(await screen.findByText(`${orderId} has been cancelled.`)).toHaveRole(
    "status",
  );
  await waitFor(() => expect(cancelButton).not.toBeInTheDocument());
  expect(document.getElementById(orderId)).toHaveFocus();
});

test("the cancelled message is cleared when the page or a filter changes", async () => {
  const user = renderApp("/orders");
  const cancelFirstOrder = async () => {
    const [cancelButton] = await screen.findAllByRole("button", {
      name: /^Cancel order/,
    });
    await user.click(cancelButton);
    await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/has been cancelled/)).toHaveRole("status");
  };
  const expectMessageCleared = () =>
    waitFor(() =>
      expect(screen.queryByText(/has been cancelled/)).not.toBeInTheDocument(),
    );

  await cancelFirstOrder();
  await user.click(screen.getByRole("button", { name: "Next" }));
  await expectMessageCleared();
  await user.click(screen.getByRole("button", { name: "Previous" }));
  await screen.findByText(/^Page 1 of/);
  expect(screen.queryByText(/has been cancelled/)).not.toBeInTheDocument();

  await cancelFirstOrder();
  await user.selectOptions(screen.getByLabelText("Status"), "placed");
  await expectMessageCleared();

  await cancelFirstOrder();
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  await expectMessageCleared();
});

test("reaching the first and last pages keeps focus on the page buttons", async () => {
  const user = renderApp("/orders?page=2");
  await screen.findByText(/^Page 2 of/);
  const previous = screen.getByRole("button", { name: "Previous" });
  await user.click(previous);
  await screen.findByText(/^Page 1 of/);
  expect(previous).toHaveAttribute("aria-disabled", "true");
  expect(previous).toHaveFocus();

  await user.keyboard("{Enter}");
  expect(screen.getByText(/^Page 1 of/)).toBeVisible();
});

test("a page that fails to load keeps focus on the orders page", async () => {
  const user = renderApp("/orders");
  await screen.findByText(/^Page 1 of/);
  api.setFailureRate(1);
  await user.click(screen.getByRole("button", { name: "Next" }));

  await screen.findByRole("alert");
  await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
});

test.each(["Yes, cancel order", "Keep order"])(
  "choosing %s after the card has left the list keeps focus on the page",
  async (choice) => {
    const user = renderApp("/orders");
    await screen.findByText(/^Page 1 of/);
    const [cancelButton] = screen.getAllByRole("button", {
      name: /^Cancel order/,
    });
    vi.mocked(Math.random).mockReturnValue(0.9);
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(cancelButton);
    await waitFor(() => expect(cancelButton).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: choice }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("main")).toHaveFocus();
  },
);

test("the result count and the no-match message share one status", async () => {
  const user = renderApp("/");
  await screen.findByText("Aravana");
  const status = screen.getByText("Showing 8 of 8 items");
  expect(status).toHaveRole("status");

  await user.type(screen.getByLabelText("Search items"), "ara");
  expect(status).toHaveTextContent("Showing 1 of 8 items");
  await user.type(screen.getByLabelText("Search items"), "x");
  expect(status).toHaveTextContent('No items match "arax".');
  expect(screen.queryByText(/^Showing/)).not.toBeInTheDocument();
});
