import { randomUUID } from "node:crypto";

export interface OrderItem {
  product: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  customerName: string;
  items: OrderItem[];
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  totalAmount: number;
  createdAt: string;
}

export type OrderInput = Pick<Order, "customerName" | "items" | "status">;

export function computeTotal(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity * item.price, 0);
}

function createOrder(input: OrderInput): Order {
  return {
    id: randomUUID(),
    ...input,
    totalAmount: computeTotal(input.items),
    createdAt: new Date().toISOString(),
  };
}

const sampleOrders: OrderInput[] = [
  {
    customerName: "Alice Johnson",
    items: [
      { product: "Laptop", quantity: 1, price: 999.99 },
      { product: "Mouse", quantity: 2, price: 29.99 },
    ],
    status: "processing",
  },
  {
    customerName: "Bob Smith",
    items: [
      { product: "Keyboard", quantity: 1, price: 149.99 },
      { product: "Monitor", quantity: 1, price: 449.99 },
    ],
    status: "shipped",
  },
  {
    customerName: "Carol Williams",
    items: [{ product: "Headphones", quantity: 3, price: 79.99 }],
    status: "delivered",
  },
  {
    customerName: "Dave Brown",
    items: [
      { product: "USB Cable", quantity: 5, price: 9.99 },
      { product: "Webcam", quantity: 1, price: 69.99 },
    ],
    status: "pending",
  },
];

export const orders = new Map<string, Order>(
  sampleOrders.map((input) => {
    const order = createOrder(input);
    return [order.id, order];
  }),
);
