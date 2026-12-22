import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as api from "../api/mockApi";
import App from "../App";

vi.mock("../api/mockApi", { spy: true });

function CurrentUrl() {
  return <output data-testid="url">{useLocation().search}</output>;
}

function renderOrders(search = "") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/orders${search}`]}>
        <App />
        <CurrentUrl />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

function placeOrder(phone: string) {
  return api.createOrder({
    requestId: crypto.randomUUID(),
    templeId: "sabarimala",
    counterId: "sabarimala-pamba",
    devoteeName: "Test Devotee",
    phone,
    collectionDate: "2030-01-01",
    lines: [{ itemId: "item-1", quantity: 2 }],
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(Math, "random").mockReturnValue(0);
  api.setFailureRate(0);
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => {
  vi.mocked(Math.random).mockRestore();
  onlineManager.setOnline(true);
});

test("filtering by status returns to page 1 and shows only matches", async () => {
  const user = renderOrders("?page=2");
  await screen.findByText(/^Page 2 of/);

  await user.selectOptions(screen.getByLabelText("Status"), "cancelled");

  await screen.findByText("10 orders found");
  expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  expect(screen.getByTestId("url")).toHaveTextContent(/^\?status=cancelled$/);
  const cards = screen.getAllByRole("listitem");
  expect(cards).toHaveLength(10);
  for (const card of cards) {
    expect(within(card).getByText("cancelled")).toBeInTheDocument();
  }
});

test("filters and page are restored from the URL", async () => {
  renderOrders("?status=placed&phone=98&page=2");

  await screen.findByText(/^Page 2 of/);
  expect(screen.getByLabelText("Status")).toHaveValue("placed");
  expect(screen.getByLabelText("Phone number")).toHaveValue("98");
  expect(api.getOrders).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ status: "placed", phone: "98", page: 2 }),
  );
});

test("clearing filters resets every filter and returns to page 1", async () => {
  const user = renderOrders("?status=placed&phone=98&page=2");
  await screen.findByText(/^Page 2 of/);

  const clearButton = screen.getByRole("button", { name: "Clear filters" });
  await user.click(clearButton);

  await screen.findByText(/^Page 1 of/);
  expect(screen.getByLabelText("Status")).toHaveValue("");
  expect(screen.getByLabelText("Phone number")).toHaveValue("");
  expect(screen.getByTestId("url")).toBeEmptyDOMElement();
  expect(clearButton).toHaveAttribute("aria-disabled", "true");
  expect(clearButton).toHaveFocus();
});

test("the selected temple survives filtering, paging and clearing", async () => {
  const user = renderOrders("?temple=attukal");
  await screen.findByText(/^Page 1 of/);
  const expectTempleKept = () => {
    for (const name of ["Items", "Cart", "Orders"]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "href",
        expect.stringMatching(/\?temple=attukal$/),
      );
    }
  };

  await user.selectOptions(screen.getByLabelText("Status"), "placed");
  await waitFor(() =>
    expect(screen.getByTestId("url")).toHaveTextContent(
      "?temple=attukal&status=placed",
    ),
  );
  expectTempleKept();

  await user.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText(/^Page 2 of/);
  expectTempleKept();
  for (const [query] of vi.mocked(api.getOrders).mock.calls) {
    expect(query).not.toHaveProperty("temple");
  }

  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  await waitFor(() =>
    expect(screen.getByTestId("url")).toHaveTextContent(/^\?temple=attukal$/),
  );
  expectTempleKept();

  await user.click(screen.getByRole("link", { name: "Items" }));
  expect(await screen.findByLabelText("Temple")).toHaveValue("attukal");
});

test("clearing filters discards a phone search that is still pending", async () => {
  const user = renderOrders("?date=2030-01-01&page=1");
  await waitFor(() => expect(api.getOrders).toHaveBeenCalled());

  await user.type(screen.getByLabelText("Phone number"), "98");
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  await new Promise((resolve) => setTimeout(resolve, 700));

  expect(screen.getByLabelText("Phone number")).toHaveValue("");
  expect(screen.getByLabelText("Collection date")).toHaveValue("");
  expect(screen.getByTestId("url")).toBeEmptyDOMElement();
  expect(api.getOrders).not.toHaveBeenCalledWith(
    expect.objectContaining({ phone: "98" }),
  );
});

test("an order card shows the phone number and collection counter", async () => {
  const { phone } = await placeOrder("9555555555");
  renderOrders(`?phone=${phone}`);

  const card = await screen.findByRole("listitem");
  expect(card).toHaveTextContent(phone);
  expect(card).toHaveTextContent("CounterPamba");
});

test("invalid URL values are ignored", async () => {
  renderOrders("?page=abc&status=lost&date=2026-02-31");
  await screen.findByText(/^Page 1 of/);
  expect(screen.getByLabelText("Status")).toHaveValue("");
  expect(screen.getByLabelText("Collection date")).toHaveValue("");
});

test("a page past the end moves to the last page", async () => {
  renderOrders("?status=cancelled&page=999");
  await screen.findByText("Page 1 of 1");
  expect(screen.getByTestId("url")).toHaveTextContent("page=1");
});

test("phone search sends one request after typing stops", async () => {
  const { phone } = await placeOrder("9111111111");
  const user = renderOrders();
  await screen.findByText(/orders found/);

  await user.type(screen.getByLabelText("Phone number"), phone);

  await screen.findByText("1 order found");
  expect(api.getOrders).toHaveBeenCalledTimes(2);
});

test("a confirmed cancel shows as cancelled under the placed filter", async () => {
  const { id, phone } = await placeOrder("9222222222");
  const user = renderOrders(`?status=placed&phone=${phone}`);

  await user.click(
    await screen.findByRole("button", { name: `Cancel order ${id}` }),
  );
  expect(
    screen.getByRole("dialog", { name: `Cancel ${id}?` }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

  const list = screen.getByRole("list", { name: "Orders" });
  expect(await within(list).findByText("cancelled")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: `Cancel order ${id}` }),
  ).not.toBeInTheDocument();
});

test("dismissing the dialog keeps the order", async () => {
  const { id, phone } = await placeOrder("9333333333");
  const user = renderOrders(`?phone=${phone}`);

  await user.click(
    await screen.findByRole("button", { name: `Cancel order ${id}` }),
  );
  await user.click(screen.getByRole("button", { name: "Keep order" }));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  const list = screen.getByRole("list", { name: "Orders" });
  expect(within(list).getByText("placed")).toBeInTheDocument();
  expect(api.cancelOrder).not.toHaveBeenCalled();
});

test("a failed cancel can be tried again", async () => {
  const { id, phone } = await placeOrder("9444444444");
  const user = renderOrders(`?phone=${phone}`);
  await user.click(
    await screen.findByRole("button", { name: `Cancel order ${id}` }),
  );

  api.setFailureRate(1);
  await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Network error");

  api.setFailureRate(0);
  await user.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
  const list = screen.getByRole("list", { name: "Orders" });
  expect(within(list).getByText("cancelled")).toBeInTheDocument();
});

test("a cancel confirmed while offline is sent instead of waiting", async () => {
  const { id, phone } = await placeOrder("9666666666");
  const user = renderOrders(`?phone=${phone}`);
  await user.click(
    await screen.findByRole("button", { name: `Cancel order ${id}` }),
  );

  onlineManager.setOnline(false);
  await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

  const list = screen.getByRole("list", { name: "Orders" });
  expect(await within(list).findByText("cancelled")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("a failed load can be tried again", async () => {
  api.setFailureRate(1);
  const user = renderOrders();
  await screen.findByRole("alert");

  api.setFailureRate(0);
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText(/orders found/)).toBeInTheDocument();
});

test("a failed refresh keeps the loaded orders without an error", async () => {
  const user = renderOrders();
  await user.click(await screen.findByRole("button", { name: "Next" }));
  await screen.findByText(/^Page 2 of/);
  await waitFor(() =>
    expect(screen.getByRole("list", { name: "Orders" })).toHaveAttribute(
      "aria-busy",
      "false",
    ),
  );

  api.setFailureRate(1);
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(api.getOrders).toHaveBeenCalledTimes(3);
  await expect(vi.mocked(api.getOrders).mock.results[2].value).rejects.toThrow(
    "Network error",
  );
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByText(/^Page 1 of/)).toBeVisible();
  expect(screen.getAllByRole("listitem")).toHaveLength(10);
});
