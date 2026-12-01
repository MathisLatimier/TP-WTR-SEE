import type { Request, Response } from "express";
import type { Order, Product, Status } from "./types.ts";

export type SseEvent =
  | { event: "order-created"; data: Order }
  | { event: "order-status"; data: Order }
  | { event: "order-cancelled"; data: Order }
  | { event: "stock"; data: Product };

const clients = new Set<Response>();
const orderClients = new Map<Order["id"], Set<Response>>();

function open(res: Response): void {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();
  res.write("retry: 5000\n\n");
}

export function subscribe(_req: Request, res: Response): void {
  open(res);
  clients.add(res);
  res.on("close", () => clients.delete(res));
}

export function subscribeOrder(orderId: Order["id"], res: Response): void {
  open(res);
  const subscribers = orderClients.get(orderId) ?? new Set<Response>();
  orderClients.set(orderId, subscribers);
  subscribers.add(res);
  res.on("close", () => {
    subscribers.delete(res);
    if (subscribers.size === 0) orderClients.delete(orderId);
  });
}

export function broadcast(sseEvent: SseEvent): void {
  const message = `event: ${sseEvent.event}\ndata: ${JSON.stringify(sseEvent.data)}\n\n`;
  for (const res of clients) res.write(message);
  if (sseEvent.event === "stock") return;
  const ended = isFinal(sseEvent.data.status);
  for (const res of orderClients.get(sseEvent.data.id) ?? []) {
    res.write(message);
    if (ended) res.end();
  }
}

export function isFinal(status: Status): boolean {
  return status === "delivered" || status === "cancelled";
}
