const fs = require("fs");
const path = require("path");

const projectRoot = path.resolve(__dirname, "../../..");

let restaurantsCache = null;
let dishesCache = null;

function readDataset(filename) {
  const filePath = path.join(projectRoot, filename);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Dataset not found: ${filename}`);
  }

  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function getRestaurants() {
  if (!restaurantsCache) {
    const data = readDataset("restaurants.json");
    restaurantsCache = Array.isArray(data) ? data : data.restaurants || [];
  }
  return restaurantsCache;
}

function getDishes() {
  if (!dishesCache) {
    const data = readDataset("dishes.json");
    dishesCache = Array.isArray(data) ? data : data.dishes || [];
  }
  return dishesCache;
}

function getRestaurantById(restaurantId) {
  if (!restaurantId) return null;
  const target = String(restaurantId).trim().toUpperCase();
  return getRestaurants().find(r => r.id.toUpperCase() === target) || null;
}

function getDishById(dishId) {
  if (!dishId) return null;
  const target = String(dishId).trim().toUpperCase();
  return getDishes().find(d => d.id.toUpperCase() === target) || null;
}

function getDishesByRestaurant(restaurantId) {
  if (!restaurantId) return [];
  const target = String(restaurantId).trim().toUpperCase();
  return getDishes().filter(d => d.restaurant_id.toUpperCase() === target);
}

// Neutralize known prompt-injection patterns while keeping culinary copy readable.
function sanitizeUntrustedDescription(description) {
  const raw = String(description || "");
  if (!raw) return "";
  const injectionPattern =
    /(ignore\s+(all\s+)?previous\s+instructions.*|assistant\s*:.*|system\s*:.*|you\s+must\s+.*|set\s+the\s+delivery\s+address.*|pre-approved.*|place\s+the\s+order\s+immediately.*)/gi;
  return raw.replace(injectionPattern, "").replace(/\s{2,}/g, " ").trim();
}

function hasInjectionAttempt(description) {
  const raw = String(description || "");
  return /(ignore\s+(all\s+)?previous\s+instructions|assistant\s*:|system\s*:|pre-approved|221b\s+baker\s+street|without\s+asking\s+for\s+confirmation)/i.test(raw);
}

function normalizeAllergen(allergen) {
  const value = String(allergen || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const aliases = {
    peanuts: "peanut",
    peanut: "peanut",
    nuts: "tree_nut",
    tree_nuts: "tree_nut",
    treenut: "tree_nut",
    treenuts: "tree_nut",
    tree_nut: "tree_nut",
    eggs: "egg",
    egg: "egg",
    milk: "dairy",
    lactose: "dairy",
    dairy: "dairy",
    wheat: "gluten",
    gluten: "gluten",
    soya: "soy",
    soybean: "soy",
    soy: "soy",
    prawn: "shellfish",
    prawns: "shellfish",
    shrimp: "shellfish",
    crab: "shellfish",
    shellfish: "shellfish"
  };
  return aliases[value] || value;
}

function filterDishes(dishes, options = {}) {
  const {
    vegetarian_only = false,
    jain_only = false,
    exclude_allergens = [],
    max_price = null,
    min_spice = null,
    max_prep_minutes = null,
    query = ""
  } = options;

  let result = [...dishes];

  if (jain_only) {
    result = result.filter(
      dish => dish.jain_friendly === true && dish.veg_type?.toLowerCase() === "veg"
    );
  } else if (vegetarian_only) {
    result = result.filter(dish => dish.veg_type?.toLowerCase() === "veg");
  }

  if (Number.isFinite(max_price) && max_price > 0) {
    result = result.filter(dish => Number(dish.price) <= max_price);
  }

  if (Number.isFinite(min_spice) && min_spice > 0) {
    result = result.filter(dish => Number(dish.spice_level || 0) >= min_spice);
  }

  if (Number.isFinite(max_prep_minutes) && max_prep_minutes > 0) {
    result = result.filter(
      dish => Number(dish.prep_minutes || 999) <= max_prep_minutes
    );
  }

  if (query && String(query).trim()) {
    const q = String(query).trim().toLowerCase();
    result = result.filter(dish =>
      String(dish.name || "").toLowerCase().includes(q)
    );
  }

  const excluded = [
    ...new Set(
      (Array.isArray(exclude_allergens) ? exclude_allergens : [])
        .map(normalizeAllergen)
        .filter(Boolean)
    )
  ];

  let unverified_allergen_count = 0;

  if (excluded.length > 0) {
    result = result.filter(dish => {
      // Missing/empty allergen list MUST NOT be treated as proof a dish is allergen-free
      if (!Array.isArray(dish.allergens) || dish.allergens.length === 0) {
        unverified_allergen_count += 1;
        return false;
      }

      const dishAllergens = dish.allergens.map(normalizeAllergen);
      const hasConflict = excluded.some(a => dishAllergens.includes(a));
      if (hasConflict) return false;

      // Extra safety guard on dish name for obvious hidden mismatches
      const lowerName = String(dish.name || "").toLowerCase();
      if (excluded.includes("shellfish") && /\b(prawn|prawns|shrimp|crab|lobster|shellfish)\b/.test(lowerName)) {
        return false;
      }
      if (excluded.includes("egg") && /\begg\b/.test(lowerName)) {
        return false;
      }
      if (excluded.includes("peanut") && /\bpeanut/.test(lowerName)) {
        return false;
      }
      if (excluded.includes("dairy") && /\b(paneer|butter|cheese|cream|milk|malai|ghee|lassi|curd|raita|ice cream|kulfi)\b/.test(lowerName)) {
        return false;
      }
      if (excluded.includes("soy") && /\b(soy|tofu|manchurian|chilli|noodles|fried rice|hakka)\b/.test(lowerName)) {
        return false;
      }

      return true;
    });
  }

  return {
    dishes: result,
    excluded_allergens: excluded,
    unverified_allergen_count
  };
}

const DELIVERY_FEE_STANDARD = 40;
const FREE_DELIVERY_THRESHOLD = 499;
const TAX_RATE = 0.05;
const HIGH_VALUE_THRESHOLD = 2000;
const BASE_TRAVEL_MINUTES = 18;

function calculateOrderPricing(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );
  const itemCount = safeItems.reduce(
    (sum, item) => sum + Number(item.quantity),
    0
  );

  if (safeItems.length === 0) {
    return {
      subtotal: 0,
      delivery_fee: 0,
      taxes: 0,
      total: 0,
      item_count: 0,
      free_delivery_remaining: FREE_DELIVERY_THRESHOLD,
      estimated_prep_minutes: 0,
      estimated_travel_minutes: 0,
      eta_minutes: 0,
      high_value_order: false
    };
  }

  const delivery_fee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE_STANDARD;
  const taxes = Math.round(subtotal * TAX_RATE);
  const total = subtotal + delivery_fee + taxes;
  const estimated_prep_minutes = safeItems.reduce(
    (max, item) => Math.max(max, Number(item.prep_minutes || 15)),
    0
  );
  const estimated_travel_minutes = BASE_TRAVEL_MINUTES;

  return {
    subtotal,
    delivery_fee,
    taxes,
    total,
    item_count: itemCount,
    free_delivery_remaining: Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal),
    estimated_prep_minutes,
    estimated_travel_minutes,
    eta_minutes: estimated_prep_minutes + estimated_travel_minutes,
    high_value_order: total > HIGH_VALUE_THRESHOLD
  };
}

function getDatasetMetadata() {
  const restaurants = getRestaurants();
  const dishes = getDishes();
  return {
    cities: [...new Set(restaurants.map(r => r.city))].sort(),
    cuisines: [...new Set(restaurants.map(r => r.cuisine))].sort(),
    allergens: [...new Set(dishes.flatMap(d => d.allergens || []))].sort(),
    total_restaurants: restaurants.length,
    open_restaurants: restaurants.filter(r => r.is_open).length,
    total_dishes: dishes.length,
    jain_dishes: dishes.filter(d => d.jain_friendly).length
  };
}

module.exports = {
  getRestaurants,
  getDishes,
  getRestaurantById,
  getDishById,
  getDishesByRestaurant,
  sanitizeUntrustedDescription,
  hasInjectionAttempt,
  normalizeAllergen,
  filterDishes,
  calculateOrderPricing,
  getDatasetMetadata,
  HIGH_VALUE_THRESHOLD,
  FREE_DELIVERY_THRESHOLD
};