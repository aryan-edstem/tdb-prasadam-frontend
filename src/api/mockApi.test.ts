import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  cancelOrder,
  createOrder,
  getItems,
  getOrders,
  setFailureRate,
} from "./mockApi";
import type { CreateOrderRequest } from "./types";

const details: Omit<CreateOrderRequest, "requestId"> = {
  templeId: "sabarimala",
  counterId: "sabarimala-pamba",
  devoteeName: "Test Devotee",
  phone: "9000000001",
  collectionDate: "2030-01-01",
  lines: [
    { itemId: "item-1", quantity: 2 },
    { itemId: "item-2", quantity: 1 },
  ],
};

const newRequest = (): CreateOrderRequest => ({
  ...details,
  requestId: crypto.randomUUID(),
});

const allOrders = { page: 1, pageSize: 1000 };

async function settle<T>(call: Promise<T>): Promise<T> {
  const [result] = await Promise.allSettled([call, vi.runAllTimersAsync()]);
  if (result.status === "rejected") throw result.reason;
  return result.value;
}

beforeEach(() => {
  vi.useFakeTimers();
  setFailureRate(0);
});

afterEach(() => {
  vi.useRealTimers();
});

test("searching ara at the first temple only matches Aravana", async () => {
  const items = await settle(getItems("sabarimala"));
  const matches = items.filter(({ name }) => /ara/i.test(name));
  expect(matches.map(({ name }) => name)).toEqual(["Aravana"]);
});

test("createOrder computes the total from its own prices", async () => {
  const order = await settle(createOrder(newRequest()));
  expect(order).toMatchObject({ total: 250, status: "placed" });
});

test.each([
  ["empty lines", { lines: [] }],
  ["an unknown item", { lines: [{ itemId: "missing", quantity: 1 }] }],
  ["an inactive item", { lines: [{ itemId: "item-9", quantity: 1 }] }],
  ["a counter from another temple", { counterId: "attukal-east" }],
])("createOrder rejects %s", async (_, change) => {
  await expect(
    settle(createOrder({ ...newRequest(), ...change })),
  ).rejects.toThrow();
});

test("a network failure does not create an order", async () => {
  const before = await settle(getOrders(allOrders));
  setFailureRate(1);
  await expect(settle(createOrder(newRequest()))).rejects.toThrow(
    "Network error",
  );
  setFailureRate(0);
  const after = await settle(getOrders(allOrders));
  expect(after.totalCount).toBe(before.totalCount);
});

test("the same requestId returns the same order", async () => {
  const request = newRequest();
  const before = await settle(getOrders(allOrders));
  const first = await settle(createOrder(request));
  const second = await settle(createOrder(request));
  expect(second).toEqual(first);

  const other = await settle(createOrder(newRequest()));
  expect(other.id).not.toBe(first.id);
  const after = await settle(getOrders(allOrders));
  expect(after.totalCount).toBe(before.totalCount + 2);
});

test("getOrders filters, sorts newest first and pages", async () => {
  const everything = await settle(getOrders(allOrders));
  const dates = everything.orders.map((order) => order.collectionDate);
  expect(dates).toEqual([...dates].sort().reverse());

  const secondPage = await settle(getOrders({ page: 2, pageSize: 10 }));
  expect(secondPage.orders).toEqual(everything.orders.slice(10, 20));
  expect(secondPage.totalCount).toBe(everything.totalCount);

  const { phone } = everything.orders[5];
  const byPhone = await settle(
    getOrders({ ...allOrders, phone: phone.slice(2, 9) }),
  );
  expect(byPhone.orders.map((order) => order.phone)).toContain(phone);
  expect(byPhone.totalCount).toBeLessThan(everything.totalCount);
});

test("cancelOrder only cancels a placed order", async () => {
  const { id } = await settle(createOrder(newRequest()));
  const cancelled = await settle(cancelOrder(id));
  expect(cancelled.status).toBe("cancelled");
  await expect(settle(cancelOrder(id))).rejects.toThrow("Only placed orders");
});

test("returned orders are copies", async () => {
  const order = await settle(createOrder(newRequest()));
  order.status = "collected";
  const cancelled = await settle(cancelOrder(order.id));
  expect(cancelled.status).toBe("cancelled");
});
