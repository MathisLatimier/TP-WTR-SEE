# WTR TP noté 1 : suivi de commandes en direct (SSE)

Dépôt Git : **TODO lien du dépôt**

## Lancement

```bash
docker compose up --build -d
```

http://localhost:3000

## API

| Route | Corps | Codes |
|-------|-------|-------|
| `GET /users` | | 200 |
| `GET /products` | | 200 |
| `GET /orders` | | 200 |
| `GET /orders/:id` | | 200, 404 |
| `POST /orders` | `{ userId, productId, quantity }` | 201, 400, 404 (client/produit), 409 (stock) |
| `POST /orders/:id/advance` | | 200, 404, 409 (livrée ou annulée) |
| `POST /orders/:id/cancel` | | 200, 404, 409 (pas en préparation) |

## SSE

`GET /events` : tous les événements. `order-created`, `order-status`, `order-cancelled` (data : la commande), `stock` (data : le produit).

`GET /orders/:id/events` : uniquement les événements de cette commande (404 si elle n'existe pas, 204 si elle est livrée ou annulée). Le flux se ferme après la livraison ou l'annulation. À la reconnexion, les événements manqués de la commande sont renvoyés à partir de `Last-Event-ID`.

## Page de suivi

http://localhost:3000/?id=[id_de_la_commande]
