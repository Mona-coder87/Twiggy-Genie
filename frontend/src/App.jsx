import { useState, useEffect, useCallback, useRef } from "react";
import {
  Sparkles,
  Utensils,
  ShoppingBag,
  ShieldCheck,
  MapPin,
  SlidersHorizontal,
  Menu,
  X,
  Compass,
  LogIn,
  LogOut,
  Home
} from "lucide-react";
import {
  DEFAULT_USER_ID,
  setAuthToken,
  logoutApi,
  fetchAddressesApi,
  createAddressApi,
  updateAddressApi,
  setDefaultAddressApi,
  deleteAddressApi,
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
import AddressesView from "./components/AddressesView";
import McpLabView from "./components/McpLabView";
import CartPanel from "./components/CartPanel";
import AuthPage from "./components/AuthPage";
import {
  OrderPreviewModal,
  OrderSuccessModal,
  OrderTrackingModal
} from "./components/OrderModals";
import "./App.css";

const INITIAL_MESSAGE = {
  role: "assistant",
  text: "Welcome to **Twiggy Genie**, your AI food ordering companion. Tell me your city, budget, cravings, or dietary preferences — I'll search 120 real restaurants and 3,000 dishes using authenticated MCP tools, filter allergens safely, and preview every order before you confirm.",
  toolCalls: []
};

function BrandLogoMark() {
  return (
    <div className="brand-mark" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 4.2c1.1-1.3-.3-2.1.4-2.9"
          stroke="#D9AE72"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="12" cy="7.2" r="1.4" fill="#F0643B" />
        <path d="M4.5 16.2a7.5 7.5 0 0 1 15 0H4.5Z" fill="#FFF8F0" />
        <rect x="3" y="17.4" width="18" height="2.2" rx="1.1" fill="#F0643B" />
        <path
          d="M8.5 13.8a4.2 4.2 0 0 1 3-3.1"
          stroke="#24243A"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function getInitials(name) {
  const parts = String(name || "Demo User")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "DU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function App() {
  const [activeTab, setActiveTab] = useState("chat");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Customer authentication (Bearer token stays strictly in JS memory)
  const [user, setUser] = useState(null);
  const [authModalMode, setAuthModalMode] = useState(null); // null | "login" | "signup"

  // Delivery addresses (for authenticated user)
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const activeUserId = user?.id || DEFAULT_USER_ID;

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
  const [toolHistory, setToolHistory] = useState([]);
  const toolCounterRef = useRef(0);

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

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const [metaRes, statusRes, cartRes, ordersRes] = await Promise.all([
          fetchMetadata().catch(() => null),
          fetchChatStatus().catch(() => null),
          fetchCart(DEFAULT_USER_ID).catch(() => null),
          fetchUserOrders(DEFAULT_USER_ID).catch(() => null)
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

  const refreshCart = useCallback(async (uid = activeUserId) => {
    try {
      const data = await fetchCart(uid);
      if (data.cart) setCart(data.cart);
    } catch (err) {
      console.error("Cart refresh error:", err);
    }
  }, [activeUserId]);

  const refreshOrders = useCallback(async (uid = activeUserId) => {
    setLoadingOrders(true);
    try {
      const data = await fetchUserOrders(uid);
      setOrders(data.orders || []);
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingOrders(false);
    }
  }, [activeUserId, showNotice]);

  const refreshAddresses = useCallback(async () => {
    setLoadingAddresses(true);
    try {
      const data = await fetchAddressesApi();
      const list = data.addresses || [];
      setAddresses(list);
      const def = list.find((a) => a.is_default) || list[0] || null;
      setSelectedAddressId(def ? def.id : null);
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingAddresses(false);
    }
  }, [showNotice]);

  const handleAuthSuccess = async ({ user: nextUser, token }) => {
    setAuthToken(token);
    setUser(nextUser);
    setAuthModalMode(null);
    if (nextUser.city) {
      setProfile((prev) => ({ ...prev, city: nextUser.city }));
    }
    showNotice(`Welcome, ${nextUser.name}!`, "success");
    await Promise.all([
      refreshCart(nextUser.id),
      refreshOrders(nextUser.id),
      refreshAddresses()
    ]);
  };

  const handleSignOut = async () => {
    try {
      await logoutApi().catch(() => null);
    } finally {
      setAuthToken(null);
      setUser(null);
      setAddresses([]);
      setSelectedAddressId(null);
      setMessages([INITIAL_MESSAGE]);
      showNotice("Signed out.");
      await Promise.all([
        refreshCart(DEFAULT_USER_ID),
        refreshOrders(DEFAULT_USER_ID)
      ]);
    }
  };

  const handleCreateAddress = async (payload) => {
    const data = await createAddressApi(payload);
    const list = data.addresses || [];
    setAddresses(list);
    if (data.address?.id) setSelectedAddressId(data.address.id);
    showNotice("Delivery address saved.", "success");
  };

  const handleUpdateAddress = async (id, payload) => {
    const data = await updateAddressApi(id, payload);
    setAddresses(data.addresses || []);
    showNotice("Delivery address updated.", "success");
  };

  const handleSetDefaultAddress = async (id) => {
    try {
      const data = await setDefaultAddressApi(id);
      setAddresses(data.addresses || []);
      setSelectedAddressId(id);
      showNotice("Default delivery address updated.", "success");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const data = await deleteAddressApi(id);
      const list = data.addresses || [];
      setAddresses(list);
      if (selectedAddressId === id) {
        const def = list.find((a) => a.is_default) || list[0] || null;
        setSelectedAddressId(def ? def.id : null);
      }
      showNotice("Address removed.");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const navigateTo = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    if (tab === "orders") refreshOrders();
    if (tab === "addresses" && user) refreshAddresses();
  };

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
      const data = await addCartItem(dish.id, 1, activeUserId);
      setCart(data.cart);
      showNotice(`Added ${dish.name} to cart.`, "success");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleUpdateQty = async (dishId, nextQty) => {
    try {
      const data = await updateCartItem(dishId, nextQty, activeUserId);
      setCart(data.cart);
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleRemoveItem = async (dishId) => {
    try {
      const data = await removeCartItem(dishId, activeUserId);
      setCart(data.cart);
      showNotice("Item removed from cart.");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handleClearCart = async () => {
    try {
      const data = await clearCartApi(activeUserId);
      setCart(data.cart);
      showNotice("Cart cleared.");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const handlePreviewOrder = async (overrideAddressId = selectedAddressId) => {
    setLoadingPreview(true);
    try {
      const data = await previewOrderApi(
        activeUserId,
        user ? overrideAddressId : null
      );
      setOrderPreview(data.preview);
      setCartOpen(false);
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSelectAddressInCheckout = async (nextAddressId) => {
    setSelectedAddressId(nextAddressId);
    if (orderPreview) {
      await handlePreviewOrder(nextAddressId);
    }
  };

  const handlePlaceOrder = async () => {
    if (!orderPreview) return;
    setLoadingPlace(true);
    try {
      const data = await placeOrderApi(orderPreview.confirmation_id, activeUserId);
      setPlacedOrder(data.order);
      setOrderPreview(null);
      await Promise.all([refreshCart(activeUserId), refreshOrders(activeUserId)]);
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
      refreshOrders(activeUserId);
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
      await refreshOrders(activeUserId);
      showNotice("Order cancelled.", "info");
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setLoadingCancel(false);
    }
  };

  const handleResetChat = async () => {
    try {
      await resetChatSession(activeUserId);
      setMessages([INITIAL_MESSAGE]);
      showNotice("Started a fresh conversation.");
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const recordToolCalls = useCallback((tools, userPrompt) => {
    if (!Array.isArray(tools) || tools.length === 0) return;
    const now = new Date().toISOString();
    const newEntries = tools.map((t) => {
      toolCounterRef.current += 1;
      return {
        id: `call-${toolCounterRef.current}`,
        timestamp: now,
        prompt: userPrompt,
        name: t.name,
        status: t.status || "completed",
        summary: t.summary || "",
        error: t.error || "",
        arguments: t.arguments || {}
      };
    });
    setToolHistory((prev) => [...newEntries.reverse(), ...prev].slice(0, 60));
  }, []);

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
        userId: activeUserId,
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
        const completedTools = finalEvent.toolCalls || liveTools;
        recordToolCalls(completedTools, text);
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            text: finalEvent.reply,
            toolCalls: completedTools,
            suggestedDishes: finalEvent.suggestedDishes || [],
            suggestedRestaurants: finalEvent.suggestedRestaurants || []
          };
          return updated;
        });
      }

      await Promise.all([refreshCart(activeUserId), refreshOrders(activeUserId)]);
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

  const userInitials = user ? getInitials(user.name) : "DU";

  const navItems = [
    { id: "chat", label: "Genie Chat", icon: Sparkles },
    { id: "restaurants", label: "Explore Restaurants", icon: Utensils },
    {
      id: "orders",
      label: "My Orders",
      icon: ShoppingBag,
      count: orders.length > 0 ? orders.length : null
    },
    {
      id: "addresses",
      label: "Delivery Addresses",
      icon: Home,
      count: user && addresses.length > 0 ? addresses.length : null
    },
    {
      id: "lab",
      label: "MCP & Evaluation",
      icon: ShieldCheck,
      count: toolHistory.length > 0 ? toolHistory.length : null
    }
  ];

  return (
    <div className="app-shell">
      {notice && (
        <div className={`toast-notice ${notice.type}`} role="status">
          {notice.text}
        </div>
      )}

      {/* Midnight Navy Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Sidebar navigation">
        <div className="sidebar-top">
          <a
            href="#top"
            className="brand-lockup"
            onClick={(e) => {
              e.preventDefault();
              navigateTo("chat");
            }}
          >
            <BrandLogoMark />
            <div className="brand-text">
              <span className="brand-name">Twiggy Genie</span>
              <span className="brand-tagline">Your AI Food Ordering Companion</span>
            </div>
          </a>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav-section" aria-label="Primary navigation">
          <span className="sidebar-section-label">Workspace</span>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-item ${activeTab === item.id ? "is-active" : ""}`}
                onClick={() => navigateTo(item.id)}
              >
                <span className="sidebar-nav-icon">
                  <Icon size={17} />
                </span>
                <span>{item.label}</span>
                {item.count !== null && item.count !== undefined && (
                  <span className="sidebar-nav-count">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-profile">
          <div className="profile-card">
            <div className="profile-avatar" aria-hidden="true">
              {userInitials}
            </div>
            <div className="profile-meta">
              <span className="profile-name">{user ? user.name : "Demo User"}</span>
              <span className="profile-badge">
                <Compass size={11} />
                <span>{user ? user.email : "Food Explorer"}</span>
              </span>
            </div>
          </div>

          {user ? (
            <button type="button" className="sidebar-signout-btn" onClick={handleSignOut}>
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              className="sidebar-auth-btn"
              onClick={() => {
                setSidebarOpen(false);
                setAuthModalMode("login");
              }}
            >
              <LogIn size={14} />
              <span>Sign In / Sign Up</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="main-column">
        <header className="workspace-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>

            <div className="toolbar-group">
              <MapPin size={14} />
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

          <div className="topbar-right">
            {!user ? (
              <button
                type="button"
                className="topbar-account-btn primary"
                onClick={() => setAuthModalMode("login")}
              >
                <LogIn size={14} />
                <span>Sign In</span>
              </button>
            ) : (
              <button
                type="button"
                className="topbar-account-btn"
                onClick={() => navigateTo("addresses")}
              >
                <MapPin size={14} />
                <span>{user.name.split(" ")[0]}</span>
              </button>
            )}

            <button
              type="button"
              className="mobile-cart-btn"
              onClick={() => setCartOpen((prev) => !prev)}
            >
              <ShoppingBag size={15} />
              <span className="num">Cart ({cart?.item_count || 0})</span>
            </button>
          </div>
        </header>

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

        <main className="stage-content">
          {activeTab === "chat" && (
            <ChatView
              messages={messages}
              sending={sendingChat}
              engine={engine}
              profile={profile}
              userInitials={userInitials}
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
              onRefreshOrders={() => refreshOrders(activeUserId)}
              onTrackById={handleTrackById}
              onCancelOrder={handleCancelOrder}
              onGoExplore={() => navigateTo("restaurants")}
            />
          )}

          {activeTab === "addresses" && (
            <AddressesView
              user={user}
              addresses={addresses}
              cities={metadata.cities}
              loading={loadingAddresses}
              onOpenAuth={(mode) => setAuthModalMode(mode)}
              onCreateAddress={handleCreateAddress}
              onUpdateAddress={handleUpdateAddress}
              onSetDefault={handleSetDefaultAddress}
              onDeleteAddress={handleDeleteAddress}
            />
          )}

          {activeTab === "lab" && (
            <McpLabView
              toolHistory={toolHistory}
              engine={engine}
              onClearHistory={() => setToolHistory([])}
            />
          )}
        </main>
      </div>

      <CartPanel
        cart={cart}
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onPreviewOrder={() => handlePreviewOrder()}
        loadingPreview={loadingPreview}
      />

      {(sidebarOpen || cartOpen) && (
        <div
          className="drawer-backdrop"
          onClick={() => {
            setSidebarOpen(false);
            setCartOpen(false);
          }}
          aria-hidden="true"
        />
      )}

      {/* Luxury Authentication Split-Screen Page */}
      {authModalMode && (
        <AuthPage
          initialMode={authModalMode}
          cities={metadata.cities}
          onSuccess={handleAuthSuccess}
          onClose={() => setAuthModalMode(null)}
        />
      )}

      {/* Order Modals */}
      <OrderPreviewModal
        preview={orderPreview}
        user={user}
        addresses={addresses}
        selectedAddressId={selectedAddressId}
        onSelectAddress={handleSelectAddressInCheckout}
        onManageAddresses={() => {
          setOrderPreview(null);
          navigateTo("addresses");
        }}
        onOpenAuth={() => {
          setOrderPreview(null);
          setAuthModalMode("login");
        }}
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
