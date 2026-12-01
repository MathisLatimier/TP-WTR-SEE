const orderId = new URLSearchParams(location.search).get("id");
document.getElementById("order-id").textContent = orderId ?? "?";
