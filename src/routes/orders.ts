import { Router, type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { orders, computeTotal, type OrderInput } from "../models/order.js";
import logger from "../logger.js";

const router = Router();

// List all orders
router.get("/", (_req: Request, res: Response) => {
  res.json([...orders.values()]);
});

// Get order by ID
router.get("/:id", (req: Request<{ id: string }>, res: Response) => {
  const order = orders.get(req.params.id);
  if (!order) {
    logger.warn("order not found", { orderId: req.params.id });
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(order);
});

// Create order
router.post("/", (req: Request, res: Response) => {
  const { customerName, items, status } = req.body as OrderInput;
  const order = {
    id: randomUUID(),
    customerName,
    items,
    status: status ?? "pending",
    totalAmount: computeTotal(items),
    createdAt: new Date().toISOString(),
  };
  orders.set(order.id, order);
  logger.info("order created", { orderId: order.id, customerName });
  res.status(201).json(order);
});

// Update order
router.put("/:id", (req: Request<{ id: string }>, res: Response) => {
  const existing = orders.get(req.params.id);
  if (!existing) {
    logger.warn("order not found", { orderId: req.params.id });
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const { customerName, items, status } = req.body as Partial<OrderInput>;
  const updated = {
    ...existing,
    customerName: customerName ?? existing.customerName,
    items: items ?? existing.items,
    status: status ?? existing.status,
    totalAmount: items ? computeTotal(items) : existing.totalAmount,
  };
  orders.set(updated.id, updated);
  logger.info("order updated", { orderId: updated.id });
  res.json(updated);
});

// Delete order
router.delete("/:id", (req: Request<{ id: string }>, res: Response) => {
  if (!orders.has(req.params.id)) {
    logger.warn("order not found", { orderId: req.params.id });
    res.status(404).json({ error: "Order not found" });
    return;
  }
  orders.delete(req.params.id);
  logger.info("order deleted", { orderId: req.params.id });
  res.status(204).end();
});

export default router;
