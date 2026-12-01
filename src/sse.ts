import type { Request, Response } from "express";
import type { Order, Product, Status } from "./types.ts";

export type SseEvent =
  | { event: "order-created"; data: Order }
  | { event: "order-status"; data: Order }
  | { event: "order-cancelled"; data: Order }
  | { event: "stock"; data: Product };

type SentEvent = { id: string; message: string };

const clients = new Set<Response>();
const orderClients = new Map<Order["id"], Set<Response>>();
const orderHistory = new Map<Order["id"], SentEvent[]>();
let lastId = 0;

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

export function subscribeOrder(order: Order, lastEventId: string | undefined, res: Response): void {
  const history = orderHistory.get(order.id) ?? [];
  const index = history.findIndex((e) => e.id === lastEventId);
  const missed = index === -1 ? [] : history.slice(index + 1);

  if (isFinal(order.status) && missed.length === 0) return void res.status(204).end();

  open(res);
  for (const e of missed) res.write(e.message);
  const last = history.at(-1);
  if (last && missed.length === 0) res.write(`id: ${last.id}\n\n`);
  if (isFinal(order.status)) return void res.end();

  const subscribers = orderClients.get(order.id) ?? new Set<Response>();
  orderClients.set(order.id, subscribers);
  subscribers.add(res);
  res.on("close", () => {
    subscribers.delete(res);
    if (subscribers.size === 0) orderClients.delete(order.id);
  });
}

export function broadcast(sseEvent: SseEvent): void {
  const id = String(++lastId);
  const message = `id: ${id}\nevent: ${sseEvent.event}\ndata: ${JSON.stringify(sseEvent.data)}\n\n`;
  for (const res of clients) res.write(message);
  if (sseEvent.event === "stock") return;

  const orderId = sseEvent.data.id;
  const history = orderHistory.get(orderId) ?? [];
  history.push({ id, message });
  orderHistory.set(orderId, history);

  const ended = isFinal(sseEvent.data.status);
  for (const res of orderClients.get(orderId) ?? []) {
    res.write(message);
    if (ended) res.end();
  }
}

function isFinal(status: Status): boolean {
  return status === "delivered" || status === "cancelled";
}
