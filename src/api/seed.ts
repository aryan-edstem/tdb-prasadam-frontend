import { addDays, format } from "date-fns";
import type {
  Counter,
  Order,
  OrderLine,
  OrderStatus,
  PrasadamItem,
  Temple,
} from "./types";

export const temples: Temple[] = [
  { id: "sabarimala", name: "Sabarimala" },
  { id: "attukal", name: "Attukal" },
];

export const items: PrasadamItem[] = [
  ["sabarimala", "Aravana", 100, true],
  ["sabarimala", "Appam", 50, true],
  ["sabarimala", "Neyyabhishekam Ghee", 120, true],
  ["sabarimala", "Panchamritham", 80, true],
  ["sabarimala", "Vibhuti", 30, true],
  ["sabarimala", "Manjal Prasadam", 20, true],
  ["sabarimala", "Unniyappam", 60, true],
  ["sabarimala", "Vella Nivedyam", 40, true],
  ["sabarimala", "Ellu Payasam", 90, false],
  ["attukal", "Pongala Payasam", 80, true],
  ["attukal", "Therali Appam", 60, true],
  ["attukal", "Mandaputtu", 70, true],
  ["attukal", "Kumkumam", 20, true],
  ["attukal", "Paal Payasam", 90, true],
  ["attukal", "Unniyappam", 50, true],
  ["attukal", "Trimadhuram", 40, true],
  ["attukal", "Aval Nivedyam", 45, false],
].map(([templeId, name, price, active], index) => ({
  id: `item-${index + 1}`,
  templeId: templeId as string,
  name: name as string,
  price: price as number,
  active: active as boolean,
}));

export const counters: Counter[] = [
  { id: "sabarimala-sannidhanam", templeId: "sabarimala", name: "Sannidhanam" },
  { id: "sabarimala-pamba", templeId: "sabarimala", name: "Pamba" },
  { id: "sabarimala-nilakkal", templeId: "sabarimala", name: "Nilakkal" },
  { id: "attukal-east", templeId: "attukal", name: "East Gate" },
  { id: "attukal-west", templeId: "attukal", name: "West Gate" },
];

const devoteeNames = [
  "Anjali Nair",
  "Rahul Menon",
  "Lakshmi Pillai",
  "Vishnu Kumar",
  "Meera Krishnan",
  "Arjun Das",
  "Divya Suresh",
];

function statusFor(index: number, dayOffset: number): OrderStatus {
  if (index % 5 === 0) return "cancelled";
  return dayOffset < 0 ? "collected" : "placed";
}

function createSeedOrder(index: number): Order {
  const temple = temples[index % temples.length];
  const templeItems = items.filter(
    (item) => item.templeId === temple.id && item.active,
  );
  const templeCounters = counters.filter(
    (counter) => counter.templeId === temple.id,
  );
  const counter = templeCounters[index % templeCounters.length];
  const dayOffset = ((index * 4) % 21) - 10;
  const lines: OrderLine[] = [0, 1].map((position) => {
    const item = templeItems[(index + position) % templeItems.length];
    return {
      itemId: item.id,
      name: item.name,
      price: item.price,
      quantity: ((index + position) % 3) + 1,
    };
  });

  return {
    id: `order-${1001 + index}`,
    templeId: temple.id,
    counterId: counter.id,
    counterName: counter.name,
    devoteeName: devoteeNames[index % devoteeNames.length],
    phone: String(9847000000 + index * 12347),
    collectionDate: format(addDays(new Date(), dayOffset), "yyyy-MM-dd"),
    lines,
    total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
    status: statusFor(index, dayOffset),
  };
}

export const seedOrders: Order[] = Array.from({ length: 50 }, (_, index) =>
  createSeedOrder(index),
);
