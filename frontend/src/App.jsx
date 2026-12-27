import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  Utensils,
  ShoppingBag,
  ShieldCheck,
  MapPin,
  SlidersHorizontal
} from "lucide-react";
import {
  fetchMetadata,
  fetchCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCartApi,
  previewOrderApi,
  placeOrderApi,
  fetchUserOrders,
  trackOrderApi,
  cancelOrderApi,
  fetchChatStatus,
  resetChatSession,
  streamChatMessage
} from "./utils/api";
import ChatView from "./components/ChatView";
import RestaurantsView from "./components/RestaurantsView";
import OrdersView from "./components/OrdersView";
import McpLabView from "./components/McpLabView";
import CartPanel from "./components/CartPanel";
import {
  OrderPreviewModal,
  OrderSuccessModal,
  OrderTrackingModal
} from "./components/OrderModals";
import "./App.css";

const INITIAL_MESSAGE = {
  role: "assistant",
  text: "Welcome to **Twiggy Genie**. Tell me your city, dietary preferences, or craving — I'll use authenticated MCP tools to search real menus, filter allergens safely, manage your cart, and preview every order before you confirm.",
  toolCalls: []
};

function App() {
  const [activeTab, setActiveTab] = useState("chat");
  const [metadata, setMetadata] = useState({
    cities: ["Bengaluru", "Chennai", "Delhi", "Hyderabad", "Mumbai", "Pune"],
    cuisines: [],
    allergens: ["dairy", "egg", "gluten", "peanut", "shellfish", "soy", "tree_nut"],
    total_restaurants: 120,
    total_dishes: 3000
  });

  const [profile, setProfile] = useState({
    city: "All",
    diet: "all",
    allergens: []
  });
  const [showAllergenPanel, setShowAllergenPanel] = useState(false);

  const [engine, setEngine] = useState("mcp-direct");
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [sendingChat, setSendingChat] = useState(false);

  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [cart, setCart] = useState({ items: [], item_count: 0, total: 0 });
  const [cartOpen, setCartOpen] = useState(false);

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [orderPreview, setOrderPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [loadingPlace, setLoadingPlace] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [loadingTrack, setLoadingTrack] = useState(false);
  const [loadingCancel, setLoadingCancel] = useState(false);

  const [notice, setNotice] = useState(null);
  const showNotice = useCallback((text, type = "info") => {
    setNotice({ text, type });
    setTimeout(() => {
      setNotice((current) => (current?.text === text ? null : current));
    }, 3400);
  }, []);

  // Initial load: metadata, chat engine status, cart, and order history
  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const [metaRes, statusRes, cartRes, ordersRes] = await Promise.all([
          fetchMetadata().catch(() => null),
          fetchChatStatus().catch(() => null),
          fetchCart().catch(() => null),
          fetchUserOrders().catch(() => null)
        ]);
        if (cancelled) return;
        if (metaRes) setMetadata(metaRes);
        if (statusRes?.engine) setEngine(statusRes.engine);
        if (cartRes?.cart) setCart(cartRes.cart);
        if (ordersRes?.orders) setOrders(ordersRes.orders);
      } catch (err) {
        console.error("Bootstrap error:", err);
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await fetchCart();
      if (data.cart) setCart(data.cart);
    } catch (err) {
      console.error("Cart refresh error:", err);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchUserOrders();
      setOrders(data.orders || []);
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingOrders(false);
    }
  }, [showNotice]);

  const handleToggleAllergen = (allergen) => {
    setProfile((prev) => {
      const exists = prev.allergens.includes(allergen);
      return {
        ...prev,
        allergens: exists
          ? prev.allergens.filter((a) => a !== allergen)
          : [...prev.allergens, allergen]
      };
    });
  };

  const handleAddToCart = async (dish) => {
    try {
      const data = await addCartItem(dish.id, 1);
      setCart(data.cart);
      showNotice(`Added ${dish.name} to cart.`, "success");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleUpdateQty = async (dishId, nextQty) => {
    try {
      const data = await updateCartItem(dishId, nextQty);
      setCart(data.cart);
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleRemoveItem = async (dishId) => {
    try {
      const data = await removeCartItem(dishId);
      setCart(data.cart);
      showNotice("Item removed from cart.");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleClearCart = async () => {
    try {
      const data = await clearCartApi();
      setCart(data.cart);
      showNotice("Cart cleared.");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handlePreviewOrder = async () => {
    setLoadingPreview(true);
    try {
      const data = await previewOrderApi();
      setOrderPreview(data.preview);
      setCartOpen(false);
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!orderPreview) return;
    setLoadingPlace(true);
    try {
      const data = await placeOrderApi(orderPreview.confirmation_id);
      setPlacedOrder(data.order);
      setOrderPreview(null);
      await Promise.all([refreshCart(), refreshOrders()]);
      showNotice("Order placed successfully!", "success");
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingPlace(false);
    }
  };

  const handleTrackById = async (orderId) => {
    setLoadingTrack(true);
    try {
      const data = await trackOrderApi(orderId);
      setTrackingOrder(data.order);
      setPlacedOrder(null);
      refreshOrders();
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingTrack(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    setLoadingCancel(true);
    try {
      const data = await cancelOrderApi(orderId);
      setTrackingOrder(data.order);
      await refreshOrders();
      showNotice("Order cancelled.", "info");
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingCancel(false);
    }
  };

  const handleResetChat = async () => {
    try {
      await resetChatSession();
      setMessages([INITIAL_MESSAGE]);
      showNotice("Started a fresh conversation.");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleSendMessage = async (text) => {
    setSendingChat(true);

    setMessages((prev) => [
      ...prev,
      { role: "user", text },
      { role: "assistant", text: "", toolCalls: [], suggestedDishes: [], suggestedRestaurants: [] }
    ]);

    try {
      let liveTools = [];

      const finalEvent = await streamChatMessage({
        message: text,
        profile,
        onEvent: (evt) => {
          if (evt.type === "tool_start") {
            liveTools = [...liveTools, evt.tool];
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last?.role === "assistant") {
                updated[updated.length - 1] = { ...last, toolCalls: liveTools };
              }
              return updated;
            });
          } else if (evt.type === "tool_end") {
            const idx = liveTools.findIndex(
              (t) => t.name === evt.tool.name && t.status === "running"
            );
            if (idx >= 0) {
              liveTools = liveTools.map((t, i) => (i === idx ? evt.tool : t));
            } else {
              liveTools = [...liveTools, evt.tool];
            }
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last?.role === "assistant") {
                updated[updated.length - 1] = { ...last, toolCalls: liveTools };
              }
              return updated;
            });
          } else if (evt.type === "text_delta") {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last?.role === "assistant") {
                updated[updated.length - 1] = { ...last, text: evt.text };
              }
              return updated;
            });
          }
        }
      });

      if (finalEvent) {
        if (finalEvent.engine) setEngine(finalEvent.engine);
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            text: finalEvent.reply,
            toolCalls: finalEvent.toolCalls || liveTools,
            suggestedDishes: finalEvent.suggestedDishes || [],
            suggestedRestaurants: finalEvent.suggestedRestaurants || []
          };
          return updated;
        });
      }

      // Sync cart and orders in case an MCP tool modified them
      await Promise.all([refreshCart(), refreshOrders()]);
    } catch (err) {
      showNotice(err.message, "error");
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          text: `Sorry, I couldn't complete that request: ${err.message}`,
          toolCalls: []
        };
        return updated;
      });
    } finally {
      setSendingChat(false);
    }
  };

  const handleOpenRestaurantFromChat = (rest) => {
    setSelectedRestaurant(rest);
    setActiveTab("restaurants");
  };

  return (
    <div className="app-shell">
      {notice && (
        <div className={`toast-notice ${notice.type}`} role="status">
          {notice.text}
        </div>
      )}

      {/* Top Navigation Bar (Clean 3-zone contract) */}
      <header className="top-bar">
        <a
          href="#top"
          className="brand-wordmark"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab("chat");
          }}
        >
          Twiggy Genie
        </a>

        <nav className="top-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-tab ${activeTab === "chat" ? "is-active" : ""}`}
            onClick={() => setActiveTab("chat")}
          >
            <Sparkles size={15} />
            <span>Genie Chat</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === "restaurants" ? "is-active" : ""}`}
            onClick={() => setActiveTab("restaurants")}
          >
            <Utensils size={15} />
            <span>Restaurants</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === "orders" ? "is-active" : ""}`}
            onClick={() => {
              setActiveTab("orders");
              refreshOrders();
            }}
          >
            <ShoppingBag size={15} />
            <span>My Orders</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === "lab" ? "is-active" : ""}`}
            onClick={() => setActiveTab("lab")}
          >
            <ShieldCheck size={15} />
            <span>MCP & Eval</span>
          </button>
        </nav>

        <div className="top-actions">
          <button
            type="button"
            className="btn-primary cart-trigger"
            onClick={() => setCartOpen((prev) => !prev)}
          >
            <ShoppingBag size={15} />
            <span>Cart ({cart?.item_count || 0})</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="workspace-grid">
        <main className="main-stage">
          {/* Shared Workspace Toolbar: City + Dietary + Allergen Profile */}
          <div className="profile-toolbar">
            <div className="toolbar-group">
              <MapPin size={14} className="toolbar-icon" />
              <select
                value={profile.city}
                onChange={(e) => setProfile((prev) => ({ ...prev, city: e.target.value }))}
                aria-label="Select city"
              >
                <option value="All">All Cities</option>
                {(metadata.cities || []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="segmented-control" role="group" aria-label="Dietary preference">
              {[
                { key: "all", label: "All Diets" },
                { key: "veg", label: "Vegetarian" },
                { key: "jain", label: "Jain" }
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={profile.diet === opt.key ? "is-active" : ""}
                  onClick={() => setProfile((prev) => ({ ...prev, diet: opt.key }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`allergen-toggle-btn ${
                showAllergenPanel || profile.allergens.length > 0 ? "is-active" : ""
              }`}
              onClick={() => setShowAllergenPanel((prev) => !prev)}
            >
              <SlidersHorizontal size={14} />
              <span>
                Allergens
                {profile.allergens.length > 0 ? ` (${profile.allergens.length})` : ""}
              </span>
            </button>
          </div>

          {showAllergenPanel && (
            <div className="allergen-bar" role="group" aria-label="Exclude allergens">
              <span className="allergen-label">Exclude safely:</span>
              {(metadata.allergens || []).map((allergen) => {
                const active = profile.allergens.includes(allergen);
                return (
                  <button
                    key={allergen}
                    type="button"
                    className={`allergen-option ${active ? "is-active" : ""}`}
                    onClick={() => handleToggleAllergen(allergen)}
                  >
                    {allergen.replace("_", " ")}
                  </button>
                );
              })}
              {profile.allergens.length > 0 && (
                <button
                  type="button"
                  className="btn-text-muted"
                  onClick={() => setProfile((prev) => ({ ...prev, allergens: [] }))}
                >
                  Clear all
                </button>
              )}
            </div>
          )}

          {/* Active Route View */}
          {activeTab === "chat" && (
            <ChatView
              messages={messages}
              sending={sendingChat}
              engine={engine}
              profile={profile}
              onSendMessage={handleSendMessage}
              onResetChat={handleResetChat}
              onAddToCart={handleAddToCart}
              onOpenRestaurant={handleOpenRestaurantFromChat}
            />
          )}

          {activeTab === "restaurants" && (
            <RestaurantsView
              metadata={metadata}
              profile={profile}
              selectedRestaurant={selectedRestaurant}
              onSelectRestaurant={setSelectedRestaurant}
              onAddToCart={handleAddToCart}
            />
          )}

          {activeTab === "orders" && (
            <OrdersView
              orders={orders}
              loading={loadingOrders}
              onRefreshOrders={refreshOrders}
              onTrackById={handleTrackById}
              onCancelOrder={handleCancelOrder}
              onGoExplore={() => setActiveTab("restaurants")}
            />
          )}

          {activeTab === "lab" && <McpLabView />}
        </main>

        <CartPanel
          cart={cart}
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onPreviewOrder={handlePreviewOrder}
          loadingPreview={loadingPreview}
        />
      </div>

      {/* Mobile cart backdrop */}
      {cartOpen && (
        <div
          className="cart-backdrop mobile-only"
          onClick={() => setCartOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Order Modals */}
      <OrderPreviewModal
        preview={orderPreview}
        loadingPlace={loadingPlace}
        onConfirmPlace={handlePlaceOrder}
        onClose={() => setOrderPreview(null)}
      />

      <OrderSuccessModal
        order={placedOrder}
        loadingTrack={loadingTrack}
        onTrack={handleTrackById}
        onClose={() => setPlacedOrder(null)}
      />

      <OrderTrackingModal
        order={trackingOrder}
        loadingTrack={loadingTrack}
        loadingCancel={loadingCancel}
        onRefresh={handleTrackById}
        onCancel={handleCancelOrder}
        onClose={() => setTrackingOrder(null)}
      />
    </div>
  );
}

export default App;
