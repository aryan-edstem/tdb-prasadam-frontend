import { counters, items, seedOrders, temples } from "./seed";
import type {
  Counter,
  CreateOrderRequest,
  Order,
  OrderLine,
  OrdersPage,
  OrdersQuery,
  PrasadamItem,
  Temple,
} from "./types";

const orders = structuredClone(seedOrders);
const ordersByRequestId = new Map<string, Order>();

let failureRate = Number(import.meta.env.VITE_API_FAILURE_RATE ?? 0.1);

export function setFailureRate(rate: number): void {
  failureRate = rate;
}

async function simulateNetwork(): Promise<void> {
  const delay = 200 + Math.random() * 800;
  await new Promise((resolve) => setTimeout(resolve, delay));
  if (Math.random() < failureRate) {
    throw new Error("Network error. Please try again.");
  }
}

export async function getTemples(): Promise<Temple[]> {
  await simulateNetwork();
  return structuredClone(temples);
}

export async function getItems(templeId: string): Promise<PrasadamItem[]> {
  await simulateNetwork();
  return structuredClone(items.filter((item) => item.templeId === templeId));
}

export async function getCounters(templeId: string): Promise<Counter[]> {
  await simulateNetwork();
  return structuredClone(
    counters.filter((counter) => counter.templeId === templeId),
  );
}

export async function createOrder(request: CreateOrderRequest): Promise<Order> {
  await simulateNetwork();

  const existingOrder = ordersByRequestId.get(request.requestId);
  if (existingOrder) {
    return structuredClone(existingOrder);
  }

  if (request.lines.length === 0) {
    throw new Error("Add at least one item to the order.");
  }

  const counter = counters.find(
    ({ id, templeId }) =>
      id === request.counterId && templeId === request.templeId,
  );
  if (!counter) {
    throw new Error("The selected counter does not belong to this temple.");
  }

  const lines: OrderLine[] = request.lines.map(({ itemId, quantity }) => {
    const item = items.find(
      ({ id, templeId }) => id === itemId && templeId === request.templeId,
    );
    if (!item?.active) {
      throw new Error("An item in the order is no longer available.");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Item quantity must be a whole number of at least 1.");
    }
    return { itemId, name: item.name, price: item.price, quantity };
  });

  const order: Order = {
    id: `order-${1001 + orders.length}`,
    templeId: request.templeId,
    counterId: counter.id,
    counterName: counter.name,
    devoteeName: request.devoteeName,
    phone: request.phone,
    collectionDate: request.collectionDate,
    lines,
    total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
    status: "placed",
  };
  orders.push(order);
  ordersByRequestId.set(request.requestId, order);
  return structuredClone(order);
}

export async function getOrders(query: OrdersQuery): Promise<OrdersPage> {
  await simulateNetwork();
  const { collectionDate, status, phone, page, pageSize } = query;
  const matches = orders
    .filter(
      (order) =>
        (!collectionDate || order.collectionDate === collectionDate) &&
        (!status || order.status === status) &&
        (!phone || order.phone.includes(phone)),
    )
    .sort(
      (a, b) =>
        b.collectionDate.localeCompare(a.collectionDate) ||
        b.id.localeCompare(a.id),
    );
  const start = (page - 1) * pageSize;
  return {
    orders: structuredClone(matches.slice(start, start + pageSize)),
    totalCount: matches.length,
  };
}

export async function cancelOrder(orderId: string): Promise<Order> {
  await simulateNetwork();
  const order = orders.find(({ id }) => id === orderId);
  if (!order) {
    throw new Error("Order not found.");
  }
  if (order.status !== "placed") {
    throw new Error("Only placed orders can be cancelled.");
  }
  order.status = "cancelled";
  return structuredClone(order);
}
