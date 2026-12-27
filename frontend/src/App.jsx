
import { useState, useEffect } from "react";
import {
  ShoppingBag,
  Send,
  Utensils,
  MapPin,
  Sparkles,
  Plus,
  Minus,
  Bot,
  User
} from "lucide-react";

import "./App.css";

// Deployed Render backend URL
const API_BASE = "https://twiggy-genie-k8f0.onrender.com";

function App() {
  const [restaurants, setRestaurants] = useState([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [restaurantError, setRestaurantError] = useState("");

  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [menuError, setMenuError] = useState("");

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm Twiggy Genie. 🍔 What would you like to eat today?"
    }
  ]);

  const [cart, setCart] = useState([]);

  const [orderPreview, setOrderPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [placedOrder, setPlacedOrder] = useState(null);
  const [loadingPlace, setLoadingPlace] = useState(false);

  const [trackingOrder, setTrackingOrder] = useState(null);
  const [loadingTrack, setLoadingTrack] = useState(false);

  // Fetch restaurants
  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/restaurants?city=Bengaluru`
        );

        if (!response.ok) {
          throw new Error("Unable to fetch restaurants");
        }

        const data = await response.json();
        setRestaurants(data.restaurants || []);
      } catch (error) {
        setRestaurantError(error.message);
      } finally {
        setLoadingRestaurants(false);
      }
    };

    fetchRestaurants();
  }, []);

  // Fetch restaurant menu
  const fetchMenu = async (restaurant) => {
    setSelectedRestaurant(restaurant);
    setMenu([]);
    setMenuError("");
    setLoadingMenu(true);

    try {
      const response = await fetch(
        `${API_BASE}/api/restaurants/${restaurant.id}/menu`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load menu");
      }

      setMenu(data.dishes || []);
    } catch (error) {
      setMenuError(error.message);
    } finally {
      setLoadingMenu(false);
    }
  };

  // Fetch cart
  const fetchCart = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/api/cart/demo-user`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch cart");
      }

      setCart(
        (data.cart?.items || []).map((item) => ({
          id: item.dish_id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        }))
      );
    } catch (error) {
      console.error("Cart error:", error);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  // Add dish to cart
  const addToCart = async (dish) => {
    try {
      const response = await fetch(
        `${API_BASE}/api/cart/demo-user/add`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            dish_id: dish.id,
            quantity: 1
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add item");
      }

      await fetchCart();
      alert("Item added successfully!");
    } catch (error) {
      alert(error.message);
    }
  };

  // Update cart quantity
  const updateQuantity = async (id, change) => {
    try {
      const item = cart.find((item) => item.id === id);

      if (!item) return;

      const newQuantity = item.quantity + change;

      const response = await fetch(
        `${API_BASE}/api/cart/demo-user/update`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            dish_id: id,
            quantity: newQuantity
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update quantity");
      }

      await fetchCart();
    } catch (error) {
      alert(error.message);
    }
  };

  // Preview order
  const handlePreviewOrder = async () => {
    try {
      setLoadingPreview(true);

      const response = await fetch(
        `${API_BASE}/api/orders/demo-user/preview`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to preview order");
      }

      setOrderPreview(data.preview);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoadingPreview(false);
    }
  };

  // Place order
  const handlePlaceOrder = async () => {
    if (!orderPreview) return;

    try {
      setLoadingPlace(true);

      const response = await fetch(
        `${API_BASE}/api/orders/demo-user/place`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            confirmation_id: orderPreview.confirmation_id
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to place order");
      }

      setPlacedOrder(data.order);
      setOrderPreview(null);

      await fetchCart();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoadingPlace(false);
    }
  };

  // Track order
  const handleTrackOrder = async () => {
    const orderId = trackingOrder?.order_id || placedOrder?.order_id;

    if (!orderId) return;

    try {
      setLoadingTrack(true);

      const response = await fetch(
        `${API_BASE}/api/orders/track/${orderId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to track order");
      }

      setTrackingOrder(data.order);
      setPlacedOrder(null);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoadingTrack(false);
    }
  };

  // Send chat message
  const sendMessage = async () => {
    if (!message.trim()) return;

    const userMessage = message.trim();

    setMessages((previous) => [
      ...previous,
      { role: "user", text: userMessage },
      {
        role: "assistant",
        text: "Thinking...",
        toolCalls: []
      }
    ]);

    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/api/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: userMessage,
            userId: "demo-user"
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "AI response failed");
      }

      setMessages((previous) => [
        ...previous.slice(0, -1),
        {
          role: "assistant",
          text: data.reply,
          toolCalls: data.toolCalls || []
        }
      ]);
    } catch (error) {
      console.error("Chat Error:", error);

      setMessages((previous) => [
        ...previous.slice(0, -1),
        {
          role: "assistant",
          text: "Sorry! I'm having trouble connecting right now. Please try again.",
          toolCalls: []
        }
      ]);
    }
  };

  // Calculate total
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">T</span>
          <span>Twiggy Genie</span>
        </div>

        <div className="sidebar-label">MENU</div>

        <div className="nav-item active">
          <Sparkles size={19} />
          AI Assistant
        </div>

        <div className="nav-item">
          <ShoppingBag size={19} />
          My Orders
        </div>

        <div className="nav-item">
          <Utensils size={19} />
          Restaurants
        </div>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">U</div>
            <div>
              <strong>Demo User</strong>
              <small>Food Explorer</small>
            </div>
          </div>
        </div>
      </aside>

      {/* Order preview modal */}
      {orderPreview && (
        <div className="checkout-overlay">
          <div className="checkout-modal">
            <h2>Review Your Order 🛒</h2>

            <p>Restaurant: {orderPreview.restaurant}</p>

            <div className="preview-items">
              {orderPreview.items.map((item) => (
                <div className="preview-item" key={item.dish_id}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>
                    ₹{item.price * item.quantity}
                  </strong>
                </div>
              ))}
            </div>

            <div className="preview-total">
              <strong>Total Amount</strong>
              <strong>₹{orderPreview.total}</strong>
            </div>

            <p className="expiry-note">
              Please confirm within 5 minutes.
            </p>

            <button
              className="checkout"
              onClick={handlePlaceOrder}
              disabled={loadingPlace}
            >
              {loadingPlace
                ? "Placing Order..."
                : "Confirm & Place Order"}
            </button>

            <button
              className="close-preview"
              onClick={() => setOrderPreview(null)}
            >
              Go Back
            </button>
          </div>
        </div>
      )}

      {/* Order success modal */}
      {placedOrder && (
        <div className="checkout-overlay">
          <div className="checkout-modal">
            <h2>🎉 Order Placed Successfully!</h2>

            <p>Your order has been confirmed.</p>

            <div className="preview-items">
              {placedOrder.items.map((item, index) => (
                <div
                  className="preview-item"
                  key={item.dish_id || index}
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                </div>
              ))}
            </div>

            <div className="preview-total">
              <strong>Total Amount</strong>
              <strong>₹{placedOrder.total}</strong>
            </div>

            <p>
              <strong>Order ID:</strong>
            </p>

            <small>{placedOrder.order_id}</small>

            <p>
              <strong>Status:</strong> {placedOrder.status}
            </p>

            <button
              className="checkout"
              onClick={handleTrackOrder}
              disabled={loadingTrack}
            >
              {loadingTrack
                ? "Checking Status..."
                : "Track My Order"}
            </button>

            <button
              className="close-preview"
              onClick={() => {
                setPlacedOrder(null);
                setTrackingOrder(null);
              }}
            >
              Continue Exploring
            </button>
          </div>
        </div>
      )}

      {/* Order tracking modal */}
      {trackingOrder && (
        <div className="checkout-overlay">
          <div className="checkout-modal">
            <h2>📦 Track Your Order</h2>

            <p>
              Order ID: {trackingOrder.order_id}
            </p>

            <div className="preview-total">
              <strong>Current Status</strong>
              <strong>{trackingOrder.status}</strong>
            </div>

            <p>Your order is being processed.</p>

            <button
              className="checkout"
              onClick={handleTrackOrder}
              disabled={loadingTrack}
            >
              {loadingTrack ? "Refreshing..." : "Refresh Status"}
            </button>

            <button
              className="close-preview"
              onClick={() => setTrackingOrder(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Main section */}
      <main className="main">
        <header className="topbar">
          <div>
            <h2>AI Food Assistant</h2>
            <p>Let AI find your perfect meal.</p>
          </div>

          <div className="location">
            <MapPin size={17} />
            Bengaluru, India
          </div>
        </header>

        <section className="chat-section">
          <div className="welcome">
            <div className="welcome-icon">
              <Sparkles size={28} />
            </div>

            <h1>What are you craving today?</h1>

            <p>
              Tell Twiggy Genie what you want.
              I'll help you discover delicious food.
            </p>
          </div>

          {/* Restaurant list */}
          <div className="restaurant-section">
            <h2>Explore Restaurants</h2>

            {loadingRestaurants && <p>Loading restaurants...</p>}
            {restaurantError && <p>{restaurantError}</p>}

            <div className="restaurant-list">
              {restaurants.map((restaurant) => (
                <div
                  className="restaurant-card"
                  key={restaurant.id}
                  onClick={() => fetchMenu(restaurant)}
                  style={{ cursor: "pointer" }}
                >
                  <div>
                    <h3>{restaurant.name}</h3>
                    <p>{restaurant.cuisine}</p>
                    <span>⭐ {restaurant.rating}</span>
                  </div>

                  <span
                    className={restaurant.is_open ? "open" : "closed"}
                  >
                    {restaurant.is_open ? "Open" : "Closed"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Restaurant menu */}
          {selectedRestaurant && (
            <div className="menu-section">
              <h2>{selectedRestaurant.name} - Menu</h2>

              {loadingMenu && <p>Loading menu...</p>}
              {menuError && <p>{menuError}</p>}

              {menu.map((dish) => (
                <div className="menu-card" key={dish.id}>
                  <div>
                    <h3>{dish.name}</h3>
                    <p>₹{dish.price} · {dish.veg_type}</p>
                    <small>
                      Spice level: {dish.spice_level}/5
                    </small>
                  </div>

                  <button onClick={() => addToCart(dish)}>
                    Add to Cart
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Chat messages */}
          <div className="chat-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`message ${item.role}`}
              >
                <div className="message-icon">
                  {item.role === "assistant" ? (
                    <Bot size={18} />
                  ) : (
                    <User size={18} />
                  )}
                </div>

                <div className="message-content">
                  {item.toolCalls?.length > 0 && (
                    <div className="tool-activity">
                      <strong>🧞 Twiggy Genie Activity</strong>

                      {item.toolCalls.map((tool, toolIndex) => (
                        <div
                          className="tool-call"
                          key={`${tool.name}-${toolIndex}`}
                        >
                          <span>
                            🔧 {tool.name.replace(/_/g, " ")}
                          </span>

                          <span className={`tool-status ${tool.status}`}>
                            {tool.status === "completed"
                              ? "✓ Completed"
                              : tool.status === "failed"
                              ? "✕ Failed"
                              : "⏳ Running"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div>{item.text}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Chat input */}
          <div className="chat-input">
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="Try: Find spicy vegetarian food under ₹300..."
            />

            <button onClick={sendMessage}>
              <Send size={19} />
            </button>
          </div>

          <p className="input-note">
            <Sparkles size={13} />
            AI-powered food discovery
          </p>
        </section>
      </main>

      {/* Cart panel */}
      <aside className="cart-panel">
        <div className="cart-heading">
          <div>
            <h2>Your Cart</h2>
            <p>{cart.length} different items</p>
          </div>

          <ShoppingBag size={23} />
        </div>

        {cart.length === 0 ? (
          <p className="empty-cart">Your cart is empty.</p>
        ) : (
          cart.map((item) => (
            <div className="cart-item" key={item.id}>
              <div className="food-image">
                <Utensils size={25} />
              </div>

              <div className="food-details">
                <strong>{item.name}</strong>
                <p>₹{item.price}</p>

                <div className="quantity">
                  <button
                    onClick={() => updateQuantity(item.id, -1)}
                  >
                    <Minus size={13} />
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    onClick={() => updateQuantity(item.id, 1)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}

        <div className="cart-footer">
          <div className="total">
            <span>Total</span>
            <strong>₹{total}</strong>
          </div>

          <button
            className="checkout"
            disabled={cart.length === 0 || loadingPreview}
            onClick={handlePreviewOrder}
          >
            {loadingPreview ? "Preparing..." : "Review Order"}
          </button>

          <p>Secure ordering with Twiggy Genie</p>
        </div>
      </aside>
    </div>
  );
}

export default App;
