const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { viewCart, clearCart } = require("./cartService");
const {
  getRestaurantById,
  getDishById,
  calculateOrderPricing
} = require("./dataService");

const stateDir = path.resolve(__dirname, "../../data");
const ordersFile = path.join(stateDir, "orders.json");

const confirmations = new Map();
const orders = new Map();

function loadOrders() {
  try {
    if (!fs.existsSync(ordersFile)) return;
    const raw = JSON.parse(fs.readFileSync(ordersFile, "utf8"));
    for (const [orderId, order] of Object.entries(raw || {})) {
      if (order && order.order_id) {
        orders.set(orderId, order);
      }
    }
  } catch (error) {
    console.warn("Could not load persisted orders:", error.message);
  }
}

function saveOrders() {
  try {
    fs.mkdirSync(stateDir, { recursive: true });
    const obj = Object.fromEntries(orders.entries());
    fs.writeFileSync(ordersFile, JSON.stringify(obj, null, 2));
  } catch (error) {
    console.warn("Could not persist orders:", error.message);
  }
}

loadOrders();

function refreshOrderStatus(order) {
  if (!order || order.status === "CANCELLED") return order;

  const elapsedSeconds =
    (Date.now() - new Date(order.created_at).getTime()) / 1000;

  if (elapsedSeconds >= 240) {
    order.status = "DELIVERED";
  } else if (elapsedSeconds >= 180) {
    order.status = "OUT_FOR_DELIVERY";
  } else if (elapsedSeconds >= 120) {
    order.status = "PREPARING";
  } else if (elapsedSeconds >= 60) {
    order.status = "ACCEPTED";
  } else {
    order.status = "PLACED";
  }

  return order;
}

function previewOrder(userId, options = {}) {
  const key = String(userId || "demo-user");
  const cart = viewCart(key);
  const deliveryAddress = options?.deliveryAddress || null;

  if (cart.items.length === 0) {
    throw new Error("Your cart is empty. Add a dish before previewing your order.");
  }

  const restaurant = getRestaurantById(cart.items[0].restaurant_id);
  if (!restaurant || !restaurant.is_open) {
    throw new Error("This restaurant is currently closed and cannot accept orders.");
  }

  // Re-validate authoritative dish prices at preview time
  const verifiedItems = cart.items.map(item => {
    const dish = getDishById(item.dish_id);
    if (!dish) {
      throw new Error(`Dish ${item.name} is no longer available`);
    }
    return {
      ...item,
      price: Number(dish.price),
      prep_minutes: Number(dish.prep_minutes || 15)
    };
  });

  const pricing = calculateOrderPricing(verifiedItems);
  const confirmationId = randomUUID();
  const expiresAt = Date.now() + 5 * 60 * 1000;

  confirmations.set(confirmationId, {
    userId: key,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantCity: restaurant.city,
    items: verifiedItems,
    pricing,
    deliveryAddress,
    expiresAt
  });

  return {
    confirmation_id: confirmationId,
    message: pricing.high_value_order
      ? `High-value order notice: This order exceeds ₹2,000 (₹${pricing.total}). Please explicitly confirm before placing it.`
      : "Please review your order and confirm before placing it.",
    restaurant_id: restaurant.id,
    restaurant: restaurant.name,
    city: restaurant.city,
    items: verifiedItems,
    delivery_address: deliveryAddress,
    ...pricing,
    expires_at: new Date(expiresAt).toISOString(),
    expires_in_minutes: 5
  };
}

function placeOrder(userId, confirmationId) {
  const key = String(userId || "demo-user");
  const confirmation = confirmations.get(confirmationId);

  if (!confirmation || confirmation.userId !== key) {
    throw new Error("Invalid or already-used confirmation ID. Please preview your order again.");
  }

  if (Date.now() > confirmation.expiresAt) {
    confirmations.delete(confirmationId);
    throw new Error("Confirmation expired. Please preview your order again.");
  }

  const restaurant = getRestaurantById(confirmation.restaurantId);
  if (!restaurant || !restaurant.is_open) {
    confirmations.delete(confirmationId);
    throw new Error("Restaurant is currently closed and cannot accept orders.");
  }

  const order = {
    order_id: randomUUID(),
    user_id: key,
    restaurant_id: confirmation.restaurantId,
    restaurant_name: confirmation.restaurantName,
    city: confirmation.restaurantCity,
    items: confirmation.items,
    delivery_address: confirmation.deliveryAddress || null,
    subtotal: confirmation.pricing.subtotal,
    delivery_fee: confirmation.pricing.delivery_fee,
    taxes: confirmation.pricing.taxes,
    total: confirmation.pricing.total,
    eta_minutes: confirmation.pricing.eta_minutes,
    status: "PLACED",
    created_at: new Date().toISOString()
  };

  orders.set(order.order_id, order);
  saveOrders();

  clearCart(key);
  confirmations.delete(confirmationId);

  return order;
}

function trackOrder(orderId) {
  const order = orders.get(String(orderId || "").trim());

  if (!order) {
    throw new Error("Order not found");
  }

  const prevStatus = order.status;
  refreshOrderStatus(order);
  if (prevStatus !== order.status) {
    saveOrders();
  }

  return order;
}

function cancelOrder(orderId) {
  const order = orders.get(String(orderId || "").trim());

  if (!order) {
    throw new Error("Order not found");
  }

  if (order.status === "CANCELLED") {
    return order;
  }

  refreshOrderStatus(order);

  if (!["PLACED", "ACCEPTED"].includes(order.status)) {
    throw new Error(
      `Order cannot be cancelled because it is already ${order.status}`
    );
  }

  order.status = "CANCELLED";
  order.cancelled_at = new Date().toISOString();
  saveOrders();

  return order;
}

function listOrders(userId) {
  const key = String(userId || "demo-user");
  const result = [];
  let changed = false;

  for (const order of orders.values()) {
    if (order.user_id === key) {
      const prev = order.status;
      refreshOrderStatus(order);
      if (prev !== order.status) changed = true;
      result.push(order);
    }
  }

  if (changed) saveOrders();

  return result.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

module.exports = {
  previewOrder,
  placeOrder,
  trackOrder,
  cancelOrder,
  listOrders
};
