const orderId = Number(new URLSearchParams(location.search).get("id"));
document.getElementById("order-id").textContent = orderId || "?";

const labels = {
  preparing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

function render(order) {
  document.getElementById("status").textContent = labels[order.status];
}

fetch(`/orders/${orderId}`)
  .then((res) => (res.ok ? res.json() : Promise.reject()))
  .then(render)
  .catch(() => {
    document.getElementById("status").textContent = "Commande introuvable";
  });

const source = new EventSource("/events");

for (const event of ["order-status", "order-cancelled"]) {
  source.addEventListener(event, (e) => {
    const order = JSON.parse(e.data);
    if (order.id === orderId) render(order);
  });
}
