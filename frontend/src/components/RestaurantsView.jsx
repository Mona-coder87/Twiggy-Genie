import { useState, useEffect } from "react";
import {
  Search,
  ArrowLeft,
  Plus,
  Clock,
  AlertCircle,
  Utensils
} from "lucide-react";
import southIndianImg from "../assets/images/cuisine_south_indian_1798374979304.jpg";
import biryaniImg from "../assets/images/cuisine_biryani_bowl_1798374979302.jpg";
import chaatImg from "../assets/images/cuisine_street_chaat_1798374979410.jpg";
import { fetchRestaurants, fetchMenu, formatRupees } from "../utils/api";

const SPOTLIGHT_CUISINES = [
  {
    cuisine: "South Indian",
    caption: "Crisp dosas, idlis & coastal staples",
    image: southIndianImg
  },
  {
    cuisine: "Biryani",
    caption: "Fragrant saffron pots & regional classics",
    image: biryaniImg
  },
  {
    cuisine: "Street Food",
    caption: "Artisanal chaat & quick evening bites",
    image: chaatImg
  }
];

function RestaurantsView({
  metadata,
  profile,
  selectedRestaurant,
  onSelectRestaurant,
  onAddToCart
}) {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [cuisine, setCuisine] = useState("All");
  const [sort, setSort] = useState("rating");
  const [openOnly, setOpenOnly] = useState(false);

  // Menu state
  const [menuData, setMenuData] = useState(null);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [menuSearch, setMenuSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minSpice, setMinSpice] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchRestaurants({
          city: profile.city,
          cuisine,
          search,
          sort,
          open_only: openOnly,
          vegetarian_only: profile.diet === "veg",
          jain_only: profile.diet === "jain",
          exclude_allergens: profile.allergens
        });
        if (!cancelled) {
          setRestaurants(data.restaurants || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [profile.city, profile.diet, profile.allergens, cuisine, search, sort, openOnly]);

  useEffect(() => {
    if (!selectedRestaurant) {
      return;
    }
    let cancelled = false;
    async function loadMenu() {
      setLoadingMenu(true);
      setMenuError("");
      try {
        const data = await fetchMenu(selectedRestaurant.id, {
          vegetarian_only: profile.diet === "veg",
          jain_only: profile.diet === "jain",
          exclude_allergens: profile.allergens,
          q: menuSearch,
          max_price: maxPrice,
          min_spice: minSpice
        });
        if (!cancelled) setMenuData(data);
      } catch (err) {
        if (!cancelled) setMenuError(err.message);
      } finally {
        if (!cancelled) setLoadingMenu(false);
      }
    }
    loadMenu();
    return () => {
      cancelled = true;
    };
  }, [selectedRestaurant, profile.diet, profile.allergens, menuSearch, maxPrice, minSpice]);

  if (selectedRestaurant) {
    const activeMenu =
      menuData?.restaurant?.id === selectedRestaurant.id ? menuData : null;
    const rest = activeMenu?.restaurant || selectedRestaurant;
    const dishes = activeMenu?.dishes || [];
    const isOpen = Boolean(rest.is_open);

    return (
      <div className="restaurants-view">
        <button
          type="button"
          className="back-link"
          onClick={() => onSelectRestaurant(null)}
        >
          <ArrowLeft size={16} />
          <span>All Restaurants</span>
        </button>

        <div className="menu-header-block">
          <div>
            <h2>{rest.name}</h2>
            <p className="menu-meta-line">
              <span>{rest.cuisine}</span>
              <span aria-hidden="true">·</span>
              <span>{rest.city}</span>
              <span aria-hidden="true">·</span>
              <span className="num">Rating {rest.rating}</span>
              <span aria-hidden="true">·</span>
              <span>{rest.open_hours}</span>
              <span aria-hidden="true">·</span>
              <span className={isOpen ? "text-success-strong" : "text-danger-strong"}>
                {isOpen ? "Open Now" : "Closed"}
              </span>
            </p>
            {rest.description && <p className="menu-desc">{rest.description}</p>}
          </div>
        </div>

        {!isOpen && (
          <div className="inline-warning">
            <AlertCircle size={16} />
            <span>This restaurant is currently closed and is not accepting new orders.</span>
          </div>
        )}

        <div className="filter-bar">
          <div className="search-field">
            <Search size={15} />
            <input
              type="text"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Search dishes in this menu..."
              aria-label="Search dishes"
            />
          </div>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            aria-label="Max price"
          >
            <option value="">Any price</option>
            <option value="200">Under ₹200</option>
            <option value="300">Under ₹300</option>
            <option value="400">Under ₹400</option>
            <option value="500">Under ₹500</option>
          </select>

          <select
            value={minSpice}
            onChange={(e) => setMinSpice(e.target.value)}
            aria-label="Spice level"
          >
            <option value="">Any spice</option>
            <option value="3">Spicy (3+ / 5)</option>
            <option value="4">Extra Spicy (4+ / 5)</option>
          </select>
        </div>

        {profile.allergens?.length > 0 && (
          <div className="allergy-callout">
            <AlertCircle size={15} />
            <span>
              Filtering out <strong>{profile.allergens.join(", ")}</strong>.{" "}
              {menuData?.unverified_allergen_count > 0 && (
                <span>
                  {menuData.unverified_allergen_count} dishes with missing allergen metadata were hidden for safety.{" "}
                </span>
              )}
              Cross-contact cannot be guaranteed; verify directly with the kitchen.
            </span>
          </div>
        )}

        {loadingMenu && <div className="state-message">Loading menu...</div>}
        {menuError && <div className="state-message error">{menuError}</div>}

        {!loadingMenu && !menuError && dishes.length === 0 && (
          <div className="state-message">
            <Utensils size={20} />
            <p>No dishes match your active filters. Try clearing price, spice, or dietary filters.</p>
          </div>
        )}

        {!loadingMenu && !menuError && dishes.length > 0 && (
          <>
            <p className="result-count">
              Showing <strong className="num">{dishes.length}</strong> of{" "}
              <span className="num">{menuData?.total_dishes ?? dishes.length}</span> dishes
            </p>
            <div className="dish-grid">
              {dishes.map((dish) => {
                const dietLabel = dish.jain_friendly
                  ? "Jain & Veg"
                  : dish.veg_type === "veg"
                  ? "Veg"
                  : dish.veg_type === "egg"
                  ? "Egg"
                  : "Non-Veg";
                const allergensText =
                  Array.isArray(dish.allergens) && dish.allergens.length > 0
                    ? `Allergens: ${dish.allergens.join(", ")}`
                    : "Allergens not listed";

                return (
                  <div className="dish-card" key={dish.id}>
                    <div className="dish-card-top">
                      <div>
                        <span className="dish-meta-kicker">
                          {dietLabel} · Spice {dish.spice_level}/5 · <span className="mono">{dish.id}</span>
                        </span>
                        <h3>{dish.name}</h3>
                      </div>
                      <span className="dish-price num">{formatRupees(dish.price)}</span>
                    </div>

                    <p className="dish-meta-sub">
                      <Clock size={12} />
                      <span>{dish.prep_minutes} min prep</span>
                      <span aria-hidden="true">·</span>
                      <span className="num">Rating {dish.rating}</span>
                    </p>
                    <p className="dish-allergen-line">{allergensText}</p>

                    <button
                      type="button"
                      className={isOpen ? "btn-primary dish-add-btn" : "btn-secondary dish-add-btn"}
                      disabled={!isOpen}
                      onClick={() => onAddToCart(dish)}
                    >
                      {isOpen ? (
                        <>
                          <Plus size={14} />
                          <span>Add to Cart</span>
                        </>
                      ) : (
                        <span>Closed</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="restaurants-view">
      <div className="section-head">
        <h2>Explore Restaurants</h2>
        <p>
          {metadata?.total_restaurants ?? 120} seeded restaurants across{" "}
          {metadata?.cities?.length ?? 6} cities · {metadata?.total_dishes ?? 3000} dishes.
        </p>
      </div>

      <div className="cuisine-spotlights">
        {SPOTLIGHT_CUISINES.map((item) => (
          <button
            key={item.cuisine}
            type="button"
            className={`spotlight-card ${cuisine === item.cuisine ? "is-active" : ""}`}
            onClick={() => setCuisine(cuisine === item.cuisine ? "All" : item.cuisine)}
          >
            <img src={item.image} alt={item.cuisine} referrerPolicy="no-referrer" />
            <div className="spotlight-scrim">
              <strong>{item.cuisine}</strong>
              <span>{item.caption}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="search-field">
          <Search size={15} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by restaurant name or cuisine..."
            aria-label="Search restaurants"
          />
        </div>

        <select
          value={cuisine}
          onChange={(e) => setCuisine(e.target.value)}
          aria-label="Filter by cuisine"
        >
          <option value="All">All Cuisines</option>
          {(metadata?.cuisines || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort restaurants"
        >
          <option value="rating">Top Rated</option>
          <option value="price">Price Band (Low–High)</option>
          <option value="name">Name (A–Z)</option>
        </select>

        <button
          type="button"
          className={`toggle-btn ${openOnly ? "is-active" : ""}`}
          onClick={() => setOpenOnly((prev) => !prev)}
        >
          Open Now Only
        </button>
      </div>

      {loading && <div className="state-message">Loading restaurants...</div>}
      {error && <div className="state-message error">{error}</div>}

      {!loading && !error && restaurants.length === 0 && (
        <div className="state-message">
          <Utensils size={20} />
          <p>No restaurants match these filters. Try another city, cuisine, or search term.</p>
        </div>
      )}

      {!loading && !error && restaurants.length > 0 && (
        <>
          <p className="result-count">
            Showing <strong className="num">{restaurants.length}</strong> restaurants
            {profile.city && profile.city !== "All" ? ` in ${profile.city}` : " across all cities"}
          </p>
          <div className="restaurant-grid">
            {restaurants.map((rest) => (
              <button
                type="button"
                className="restaurant-item-card"
                key={rest.id}
                onClick={() => onSelectRestaurant(rest)}
              >
                <div className="rest-card-head">
                  <h3>{rest.name}</h3>
                  <span className={`rest-state ${rest.is_open ? "open" : "closed"}`}>
                    {rest.is_open ? "Open" : "Closed"}
                  </span>
                </div>
                <p className="rest-meta-line">
                  <span>{rest.cuisine}</span>
                  <span aria-hidden="true">·</span>
                  <span>{rest.city}</span>
                  <span aria-hidden="true">·</span>
                  <span className="num">Rating {rest.rating}</span>
                  <span aria-hidden="true">·</span>
                  <span>{"₹".repeat(Math.max(1, rest.price_band || 1))}</span>
                </p>
                <p className="rest-hours-line">
                  {rest.open_hours} · <span className="mono">{rest.id}</span>
                </p>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default RestaurantsView;
