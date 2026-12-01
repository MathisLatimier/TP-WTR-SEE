import express from "express";
import { initDb, getUsers, getProducts, getOrders } from "./db.ts";

const app = express();
app.use(express.json());
app.use(express.static("public"));

await initDb();


app.get("/users", async (_req, res) => {
  res.json(await getUsers());
});

app.get("/products", async (_req, res) => {
  res.json(await getProducts());
});

app.get("/orders", async (_req, res) => {
  res.json(await getOrders());
});


const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
