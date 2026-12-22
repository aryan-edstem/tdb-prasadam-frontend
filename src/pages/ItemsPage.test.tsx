import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getItems, getTemples, setFailureRate } from "../api/mockApi";
import ItemsPage from "./ItemsPage";

vi.mock("../api/mockApi", { spy: true });

function renderPage(url = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={queryClient}>
        <ItemsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  setFailureRate(0);
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("searching ara shows Aravana and hides other items", async () => {
  renderPage();
  expect(screen.getByRole("status")).toHaveTextContent("Loading temples");
  expect(await screen.findByText("Appam")).toBeVisible();

  await userEvent.type(screen.getByLabelText("Search items"), " ARA ");

  expect(screen.getByText("Aravana")).toBeVisible();
  expect(screen.getByText("₹100")).toBeVisible();
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

test("inactive items are not offered", async () => {
  renderPage();
  expect(await screen.findByText("Aravana")).toBeVisible();
  expect(screen.queryByText("Ellu Payasam")).not.toBeInTheDocument();
});

test("a search without matches says so", async () => {
  renderPage();
  await screen.findByText("Aravana");
  await userEvent.type(screen.getByLabelText("Search items"), "laddu");
  expect(screen.getByRole("status")).toHaveTextContent(
    'No items match "laddu".',
  );
  expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
});

test("a failed temple load can be retried", async () => {
  vi.mocked(getTemples).mockRejectedValueOnce(new Error("Network error"));
  renderPage();
  expect(await screen.findByRole("alert")).toHaveTextContent("temples");

  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Aravana")).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("a failed item load can be retried", async () => {
  vi.mocked(getItems).mockRejectedValueOnce(new Error("Network error"));
  renderPage();
  expect(await screen.findByRole("alert")).toHaveTextContent("items");
  expect(screen.getByLabelText("Temple")).toBeEnabled();

  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Aravana")).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("changing the temple shows its items and clears the search", async () => {
  renderPage();
  await screen.findByText("Aravana");
  await userEvent.type(screen.getByLabelText("Search items"), "ara");
  await userEvent.selectOptions(screen.getByLabelText("Temple"), "Attukal");
  expect(await screen.findByText("Mandaputtu")).toBeVisible();
  expect(screen.getByLabelText("Search items")).toHaveValue("");
  expect(screen.queryByText("Aravana")).not.toBeInTheDocument();
});

test.each([
  ["/?temple=attukal", "Attukal"],
  ["/?temple=unknown", "Sabarimala"],
])("%s selects %s", async (url, templeName) => {
  renderPage(url);
  expect(await screen.findByLabelText("Temple")).toHaveDisplayValue(templeName);
});
