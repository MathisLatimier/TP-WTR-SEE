import type { Request, Response } from "express";
import type { Order, Product } from "./types.ts";

export type SseEvent =
  | { event: "order-created"; data: Order }
  | { event: "order-status"; data: Order }
  | { event: "order-cancelled"; data: Order }
  | { event: "stock"; data: Product };

const clients = new Set<Response>();

export function subscribe(_req: Request, res: Response): void {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();
  clients.add(res);
  res.on("close", () => clients.delete(res));
}

export function broadcast({ event, data }: SseEvent): void {
  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(message);
}
