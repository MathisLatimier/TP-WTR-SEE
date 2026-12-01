import express from "express";
import { db, initDb, getUsers, getProducts, getOrders, nextId } from "./db.ts";
import type { Order, Status } from "./types.ts";
import { subscribe, subscribeOrder, broadcast, isFinal } from "./sse.ts";

const app = express();
app.use(express.json());
app.use(express.static("public"));

await initDb();


app.get("/events", subscribe);

app.get("/users", async (_req, res) => {
  res.json(await getUsers());
});

app.get("/products", async (_req, res) => {
  res.json(await getProducts());
});

app.get("/orders", async (_req, res) => {
  res.json(await getOrders());
});

app.get("/orders/:id", async (req, res) => {
  const order = (await getOrders()).find((o) => o.id === Number(req.params.id));
  if (!order) return void res.status(404).json({ error: "Commande introuvable" });
  res.json(order);
});

app.get("/orders/:id/events", async (req, res) => {
  const order = (await getOrders()).find((o) => o.id === Number(req.params.id));
  if (!order) return void res.status(404).json({ error: "Commande introuvable" });
  if (isFinal(order.status)) return void res.status(204).end();
  subscribeOrder(order.id, res);
});

function isPositiveInt(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v > 0;
}

function isValidOrderBody(b: unknown): b is Pick<Order, "userId" | "productId" | "quantity"> {
  const o = b as Record<string, unknown> | undefined;
  return isPositiveInt(o?.userId) && isPositiveInt(o?.productId) && isPositiveInt(o?.quantity);
}

app.post("/orders", async (req, res) => {
  if (!isValidOrderBody(req.body)) {
    return void res
      .status(400)
      .json({ error: "userId, productId et quantity doivent être des entiers positifs" });
  }
  const { userId, productId, quantity } = req.body;

  const user = (await getUsers()).find((u) => u.id === userId);
  if (!user) return void res.status(404).json({ error: "Utilisateur introuvable" });

  const products = await getProducts();
  const productIndex = products.findIndex((p) => p.id === productId);
  const product = products[productIndex];
  if (!product) return void res.status(404).json({ error: "Produit introuvable" });

  if (product.stock < quantity) {
    return void res.status(409).json({ error: "Stock insuffisant", stock: product.stock });
  }

  const stock = product.stock - quantity;
  await db.push(`/products[${productIndex}]/stock`, stock);
  broadcast({ event: "stock", data: { ...product, stock } });

  const order: Order = {
    id: nextId(await getOrders()),
    userId,
    productId,
    quantity,
    status: "preparing",
    createdAt: new Date().toISOString(),
  };
  await db.push("/orders[]", order);
  broadcast({ event: "order-created", data: order });
  res.status(201).json(order);
});

const nextStatus: Partial<Record<Status, Status>> = {
  preparing: "shipped",
  shipped: "delivered",
};

app.post("/orders/:id/advance", async (req, res) => {
  const orders = await getOrders();
  const index = orders.findIndex((o) => o.id === Number(req.params.id));
  const order = orders[index];
  if (!order) return void res.status(404).json({ error: "Commande introuvable" });

  const status = nextStatus[order.status];
  if (!status) {
    return void res.status(409).json({ error: `Commande ${order.status}, statut final` });
  }

  const updated: Order = { ...order, status };
  await db.push(`/orders[${index}]`, updated);
  broadcast({ event: "order-status", data: updated });
  if (status === "shipped") scheduleDelivery(updated.id);
  res.json(updated);
});

const DELIVERY_DELAY_MS = 20_000;

function scheduleDelivery(orderId: Order["id"]): void {
  setTimeout(async () => {
    const orders = await getOrders();
    const index = orders.findIndex((o) => o.id === orderId);
    const order = orders[index];
    if (order?.status !== "shipped") return;
    const delivered: Order = { ...order, status: "delivered" };
    await db.push(`/orders[${index}]`, delivered);
    broadcast({ event: "order-status", data: delivered });
  }, DELIVERY_DELAY_MS);
}

for (const order of await getOrders()) {
  if (order.status === "shipped") scheduleDelivery(order.id);
}

app.post("/orders/:id/cancel", async (req, res) => {
  const orders = await getOrders();
  const index = orders.findIndex((o) => o.id === Number(req.params.id));
  const order = orders[index];
  if (!order) return void res.status(404).json({ error: "Commande introuvable" });

  if (order.status !== "preparing") {
    return void res.status(409).json({ error: `Commande ${order.status}, annulation impossible` });
  }

  const products = await getProducts();
  const productIndex = products.findIndex((p) => p.id === order.productId);
  const product = products[productIndex];
  if (product) {
    const stock = product.stock + order.quantity;
    await db.push(`/products[${productIndex}]/stock`, stock);
    broadcast({ event: "stock", data: { ...product, stock } });
  }

  const updated: Order = { ...order, status: "cancelled" };
  await db.push(`/orders[${index}]`, updated);
  broadcast({ event: "order-cancelled", data: updated });
  res.json(updated);
});


const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
