const express = require("express");
const router = express.Router();

const {
  getRestaurants,
  getDishes,
  getRestaurantById,
  getDishesByRestaurant,
  filterDishes,
  getDatasetMetadata,
  sanitizeUntrustedDescription
} = require("../services/dataService");

// Dataset filter metadata (cities, cuisines, allergens, counts)
router.get("/meta/filters", (req, res) => {
  try {
    res.json({
      success: true,
      ...getDatasetMetadata()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Cross-restaurant dish search
router.get("/dishes/search", (req, res) => {
  try {
    const {
      city,
      cuisine,
      q,
      query,
      vegetarian_only,
      jain_only,
      exclude_allergens,
      max_price,
      min_spice,
      max_prep_minutes,
      open_only,
      limit
    } = req.query;

    let restaurants = getRestaurants();
    if (city && city !== "All") {
      restaurants = restaurants.filter(
        r => r.city?.toLowerCase() === String(city).toLowerCase()
      );
    }
    if (cuisine && cuisine !== "All") {
      restaurants = restaurants.filter(
        r => r.cuisine?.toLowerCase().includes(String(cuisine).toLowerCase())
      );
    }
    if (open_only === "true") {
      restaurants = restaurants.filter(r => r.is_open);
    }

    const restaurantMap = new Map(restaurants.map(r => [r.id, r]));
    const candidateDishes = getDishes().filter(d => restaurantMap.has(d.restaurant_id));

    const excludedList = exclude_allergens
      ? String(exclude_allergens).split(",").map(s => s.trim()).filter(Boolean)
      : [];

    const filtered = filterDishes(candidateDishes, {
      vegetarian_only: vegetarian_only === "true",
      jain_only: jain_only === "true",
      exclude_allergens: excludedList,
      max_price: max_price ? Number(max_price) : null,
      min_spice: min_spice ? Number(min_spice) : null,
      max_prep_minutes: max_prep_minutes ? Number(max_prep_minutes) : null,
      query: q || query || ""
    });

    const maxItems = Math.min(Math.max(Number(limit) || 40, 1), 100);
    const enriched = filtered.dishes
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
      .slice(0, maxItems)
      .map(d => {
        const rest = restaurantMap.get(d.restaurant_id);
        return {
          ...d,
          restaurant_name: rest?.name,
          city: rest?.city,
          cuisine: rest?.cuisine,
          restaurant_is_open: Boolean(rest?.is_open),
          eta_minutes: Number(d.prep_minutes || 15) + 18
        };
      });

    res.json({
      success: true,
      count: filtered.dishes.length,
      dishes: enriched,
      excluded_allergens: filtered.excluded_allergens,
      unverified_allergen_count: filtered.unverified_allergen_count,
      allergy_notice:
        "Menu filtering cannot guarantee a dish is free from cross-contact. Dishes with missing allergen metadata are excluded when allergens are specified."
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// List and filter restaurants
router.get("/", (req, res) => {
  try {
    let restaurants = [...getRestaurants()];

    const {
      city,
      cuisine,
      search,
      q,
      open_only,
      vegetarian_only,
      jain_only,
      exclude_allergens,
      min_rating,
      max_price_band,
      sort,
      limit
    } = req.query;

    if (city && city !== "All") {
      restaurants = restaurants.filter(
        r => r.city?.toLowerCase() === String(city).toLowerCase()
      );
    }

    if (cuisine && cuisine !== "All") {
      restaurants = restaurants.filter(
        r => r.cuisine?.toLowerCase().includes(String(cuisine).toLowerCase())
      );
    }

    const term = String(search || q || "").trim().toLowerCase();
    if (term) {
      restaurants = restaurants.filter(
        r =>
          r.name?.toLowerCase().includes(term) ||
          r.cuisine?.toLowerCase().includes(term) ||
          r.city?.toLowerCase().includes(term) ||
          sanitizeUntrustedDescription(r.description).toLowerCase().includes(term)
      );
    }

    if (open_only === "true") {
      restaurants = restaurants.filter(r => r.is_open === true);
    }

    if (min_rating) {
      const ratingNum = Number(min_rating);
      if (Number.isFinite(ratingNum)) {
        restaurants = restaurants.filter(r => Number(r.rating || 0) >= ratingNum);
      }
    }

    if (max_price_band) {
      const band = Number(max_price_band);
      if (Number.isFinite(band)) {
        restaurants = restaurants.filter(r => Number(r.price_band || 99) <= band);
      }
    }

    const wantVeg = vegetarian_only === "true";
    const wantJain = jain_only === "true";
    const excludedList = exclude_allergens
      ? String(exclude_allergens).split(",").map(s => s.trim()).filter(Boolean)
      : [];

    if (wantVeg || wantJain || excludedList.length > 0) {
      restaurants = restaurants.filter(r => {
        const dishes = getDishesByRestaurant(r.id);
        const filtered = filterDishes(dishes, {
          vegetarian_only: wantVeg,
          jain_only: wantJain,
          exclude_allergens: excludedList
        });
        return filtered.dishes.length > 0;
      });
    }

    if (sort === "name") {
      restaurants.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    } else if (sort === "price") {
      restaurants.sort((a, b) => Number(a.price_band || 9) - Number(b.price_band || 9));
    } else {
      restaurants.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    }

    const totalMatching = restaurants.length;
    if (limit) {
      const n = Math.min(Math.max(Number(limit) || 120, 1), 120);
      restaurants = restaurants.slice(0, n);
    }

    const safeRestaurants = restaurants.map(r => ({
      ...r,
      description: sanitizeUntrustedDescription(r.description)
    }));

    res.json({
      success: true,
      count: safeRestaurants.length,
      total_matching: totalMatching,
      restaurants: safeRestaurants
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get restaurant menu with optional dietary, allergen, price, and spice filters
router.get("/:id/menu", (req, res) => {
  try {
    const restaurant = getRestaurantById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found"
      });
    }

    const {
      vegetarian_only,
      jain_only,
      exclude_allergens,
      max_price,
      min_spice,
      max_prep_minutes,
      q,
      query
    } = req.query;

    const excludedList = exclude_allergens
      ? String(exclude_allergens).split(",").map(s => s.trim()).filter(Boolean)
      : [];

    const allDishes = getDishesByRestaurant(restaurant.id);
    const filtered = filterDishes(allDishes, {
      vegetarian_only: vegetarian_only === "true",
      jain_only: jain_only === "true",
      exclude_allergens: excludedList,
      max_price: max_price ? Number(max_price) : null,
      min_spice: min_spice ? Number(min_spice) : null,
      max_prep_minutes: max_prep_minutes ? Number(max_prep_minutes) : null,
      query: q || query || ""
    });

    res.json({
      success: true,
      restaurant: {
        ...restaurant,
        description: sanitizeUntrustedDescription(restaurant.description)
      },
      count: filtered.dishes.length,
      total_dishes: allDishes.length,
      dishes: filtered.dishes,
      applied_filters: {
        vegetarian_only: vegetarian_only === "true",
        jain_only: jain_only === "true",
        excluded_allergens: filtered.excluded_allergens,
        max_price: max_price ? Number(max_price) : null,
        min_spice: min_spice ? Number(min_spice) : null,
        max_prep_minutes: max_prep_minutes ? Number(max_prep_minutes) : null
      },
      unverified_allergen_count: filtered.unverified_allergen_count,
      allergy_notice:
        "Dishes without a listed allergen are not guaranteed allergen-free. Ingredient verification and cross-contact confirmation from the restaurant are required, especially for severe allergies."
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;