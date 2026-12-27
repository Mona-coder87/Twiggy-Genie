const fs = require("fs");
const path = require("path");
const {
  getDishById,
  getRestaurantById,
  calculateOrderPricing
} = require("./dataService");

const stateDir = path.resolve(__dirname, "../../data");
const stateFile = path.join(stateDir, "carts.json");

const carts = new Map();

function loadState() {
  try {
    if (!fs.existsSync(stateFile)) return;
    const raw = JSON.parse(fs.readFileSync(stateFile, "utf8"));
    for (const [userId, items] of Object.entries(raw || {})) {
      if (Array.isArray(items)) {
        carts.set(userId, items);
      }
    }
  } catch (error) {
    console.warn("Could not load persisted cart state:", error.message);
  }
}

function saveState() {
  try {
    fs.mkdirSync(stateDir, { recursive: true });
    const obj = Object.fromEntries(carts.entries());
    fs.writeFileSync(stateFile, JSON.stringify(obj, null, 2));
  } catch (error) {
    console.warn("Could not persist cart state:", error.message);
  }
}

loadState();

function getCartItems(userId) {
  const key = String(userId || "demo-user");
  if (!carts.has(key)) {
    carts.set(key, []);
  }
  return carts.get(key);
}

function addToCart(userId, dishId, quantity = 1) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
    throw new Error("Quantity must be a whole number between 1 and 50");
  }

  const dish = getDishById(dishId);
  if (!dish) {
    throw new Error(`Dish not found: ${dishId}`);
  }

  const restaurant = getRestaurantById(dish.restaurant_id);
  if (!restaurant) {
    throw new Error("Restaurant not found");
  }
  if (!restaurant.is_open) {
    throw new Error(`${restaurant.name} is currently closed and not accepting orders`);
  }

  const cart = getCartItems(userId);

  if (cart.length > 0 && cart[0].restaurant_id !== dish.restaurant_id) {
    const currentRestaurant = cart[0].restaurant_name || cart[0].restaurant_id;
    throw new Error(
      `Your cart already has items from ${currentRestaurant}. Please clear your cart or order from one restaurant at a time.`
    );
  }

  const existingItem = cart.find(item => item.dish_id === dish.id);

  if (existingItem) {
    const updatedQty = existingItem.quantity + qty;
    if (updatedQty > 50) {
      throw new Error("Maximum quantity per dish is 50");
    }
    existingItem.quantity = updatedQty;
  } else {
    cart.push({
      dish_id: dish.id,
      restaurant_id: dish.restaurant_id,
      restaurant_name: restaurant.name,
      city: restaurant.city,
      name: dish.name,
      price: Number(dish.price), // Authoritative backend price
      veg_type: dish.veg_type,
      jain_friendly: Boolean(dish.jain_friendly),
      spice_level: dish.spice_level,
      allergens: Array.isArray(dish.allergens) ? dish.allergens : [],
      prep_minutes: Number(dish.prep_minutes || 15),
      quantity: qty
    });
  }

  saveState();
  return viewCart(userId);
}

function viewCart(userId) {
  const key = String(userId || "demo-user");
  const items = getCartItems(key);
  const pricing = calculateOrderPricing(items);
  const restaurant = items.length > 0 ? getRestaurantById(items[0].restaurant_id) : null;

  return {
    user_id: key,
    restaurant_id: restaurant?.id || null,
    restaurant_name: restaurant?.name || null,
    restaurant_city: restaurant?.city || null,
    items,
    ...pricing
  };
}

function updateQuantity(userId, dishId, quantity) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty)) {
    throw new Error("Quantity must be a whole number");
  }
  if (qty > 50) {
    throw new Error("Maximum quantity per dish is 50");
  }

  const cart = getCartItems(userId);
  const normalizedId = String(dishId || "").trim().toUpperCase();
  const item = cart.find(i => i.dish_id.toUpperCase() === normalizedId);

  if (!item) {
    throw new Error("Dish is not in the cart");
  }

  if (qty <= 0) {
    return removeFromCart(userId, dishId);
  }

  item.quantity = qty;
  saveState();
  return viewCart(userId);
}

function removeFromCart(userId, dishId) {
  const cart = getCartItems(userId);
  const normalizedId = String(dishId || "").trim().toUpperCase();
  const index = cart.findIndex(i => i.dish_id.toUpperCase() === normalizedId);

  if (index === -1) {
    throw new Error("Dish is not in the cart");
  }

  cart.splice(index, 1);
  saveState();
  return viewCart(userId);
}

function clearCart(userId) {
  const key = String(userId || "demo-user");
  carts.set(key, []);
  saveState();
  return viewCart(key);
}

module.exports = {
  addToCart,
  viewCart,
  updateQuantity,
  removeFromCart,
  clearCart
};
