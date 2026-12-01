# WTR — TP noté 1 : suivi de commandes en direct (SSE)

Dépôt Git : **TODO lien du dépôt**

## Lancement

```bash
docker compose up --build -d
```

L'application répond sur http://localhost:3000. Les données sont persistées dans `data/db.json` (JsonDB).

En local sans Docker : `npm install` puis `npm run dev`.

## API REST

| Méthode | Route       | Description              | Codes |
|---------|-------------|--------------------------|-------|
| GET     | `/users`    | Liste des utilisateurs   | 200   |
| GET     | `/products` | Liste des produits       | 200   |
| GET     | `/orders`   | Liste des commandes      | 200   |

TODO : routes de création, changement de statut, annulation, flux SSE.

## Avancement

| Exigence | État |
|----------|------|
| F1 – F10 | TODO |
| B1 – B4  | TODO |
