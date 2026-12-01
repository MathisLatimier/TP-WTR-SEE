import { JsonDB, Config } from "node-json-db";
import type { Order, Product, User } from "./types.ts";

export const db = new JsonDB(new Config("data/db", true, true, "/"));

const seedUsers: User[] = [
  { id: 1, name: "Alice Martin", username: "alice", email: "alice@example.com" },
  { id: 2, name: "Bob Durand", username: "bob", email: "bob@example.com" },
];

const seedProducts: Product[] = [
  { id: 1, name: "Clavier mécanique", stock: 10 },
  { id: 2, name: "Souris sans fil", stock: 5 },
  { id: 3, name: "Écran 27 pouces", stock: 3 },
];

export async function initDb(): Promise<void> {
  if (!(await db.exists("/users"))) await db.push("/users", seedUsers);
  if (!(await db.exists("/products"))) await db.push("/products", seedProducts);
  if (!(await db.exists("/orders"))) await db.push("/orders", [] satisfies Order[]);
}

export async function getUsers(): Promise<User[]> {
  return db.getData("/users");
}

export async function getProducts(): Promise<Product[]> {
  return db.getData("/products");
}

export async function getOrders(): Promise<Order[]> {
  return db.getData("/orders");
}

export function nextId(items: { id: number }[]): number {
  return items.reduce((max, i) => Math.max(max, i.id), 0) + 1;
}
