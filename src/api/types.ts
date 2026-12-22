export type Temple = {
  id: string;
  name: string;
};

export type PrasadamItem = {
  id: string;
  templeId: string;
  name: string;
  price: number;
  active: boolean;
};

export type Counter = {
  id: string;
  templeId: string;
  name: string;
};

export type OrderStatus = "placed" | "collected" | "cancelled";

export type OrderLine = {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
};

export type Order = {
  id: string;
  templeId: string;
  counterId: string;
  counterName: string;
  devoteeName: string;
  phone: string;
  collectionDate: string;
  lines: OrderLine[];
  total: number;
  status: OrderStatus;
};

export type CreateOrderRequest = {
  requestId: string;
  templeId: string;
  counterId: string;
  devoteeName: string;
  phone: string;
  collectionDate: string;
  lines: { itemId: string; quantity: number }[];
};

export type OrdersQuery = {
  collectionDate?: string;
  status?: OrderStatus;
  phone?: string;
  page: number;
  pageSize: number;
};

export type OrdersPage = {
  orders: Order[];
  totalCount: number;
};
