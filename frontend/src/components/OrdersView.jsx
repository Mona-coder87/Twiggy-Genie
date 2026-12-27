import { useState } from "react";
import { Search, RefreshCw, Package, XCircle, Clock, ArrowRight, MapPin } from "lucide-react";
import { formatRupees } from "../utils/api";

function OrdersView({
  orders,
  loading,
  onRefreshOrders,
  onTrackById,
  onCancelOrder,
  onGoExplore
}) {
  const [lookupId, setLookupId] = useState("");

  const handleLookup = (e) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    onTrackById(lookupId.trim());
  };

  return (
    <div className="orders-view">
      <div className="section-head-row">
        <div>
          <h2>My Orders</h2>
          <p>Track live order statuses, review receipts, or cancel eligible orders.</p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={onRefreshOrders}
          disabled={loading}
        >
          <RefreshCw size={14} />
          <span>{loading ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      <form className="lookup-bar" onSubmit={handleLookup}>
        <div className="search-field">
          <Search size={15} />
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Lookup order by Order ID (UUID)..."
            aria-label="Lookup Order ID"
          />
        </div>
        <button type="submit" className="btn-navy" disabled={!lookupId.trim()}>
          <span>Track Order</span>
          <ArrowRight size={14} />
        </button>
      </form>

      {orders.length === 0 ? (
        <div className="empty-panel">
          <div className="empty-icon-wrap">
            <Package size={26} />
          </div>
          <h3>No orders placed yet</h3>
          <p>
            Once you confirm an order through Genie Chat or a restaurant menu, it will appear here for live tracking and cancellation.
          </p>
          <button type="button" className="btn-primary" onClick={onGoExplore}>
            Explore Restaurants
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const canCancel = ["PLACED", "ACCEPTED"].includes(order.status);
            const statusClass = String(order.status || "PLACED").toLowerCase();

            return (
              <div className="order-history-card" key={order.order_id}>
                <div className="order-card-head">
                  <div>
                    <h3>{order.restaurant_name || "Twiggy Partner"}</h3>
                    <p className="order-meta">
                      <code className="mono">{order.order_id}</code>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(order.created_at).toLocaleString()}</span>
                    </p>
                  </div>
                  <div className="order-card-right">
                    <span className={`order-status-pill ${statusClass}`}>
                      {order.status.replace(/_/g, " ")}
                    </span>
                    <span className="order-total-val num">{formatRupees(order.total)}</span>
                  </div>
                </div>

                <div className="order-items-summary">
                  {(order.items || [])
                    .map((i) => `${i.name} × ${i.quantity}`)
                    .join("  ·  ")}
                </div>

                {order.delivery_address && (
                  <div className="order-address-note">
                    <MapPin size={13} />
                    <span>
                      {order.delivery_address.label}: {order.delivery_address.street}, {order.delivery_address.city} — {order.delivery_address.pincode}
                    </span>
                  </div>
                )}

                <div className="order-card-footer">
                  <span className="eta-line">
                    <Clock size={14} />
                    <span>
                      {order.status === "CANCELLED"
                        ? "Order cancelled"
                        : `Estimated delivery ~${order.eta_minutes || 28} mins`}
                    </span>
                  </span>

                  <div className="order-card-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onTrackById(order.order_id)}
                    >
                      Track Order
                    </button>
                    {canCancel && (
                      <button
                        type="button"
                        className="btn-danger-outline"
                        onClick={() => onCancelOrder(order.order_id)}
                      >
                        <XCircle size={14} />
                        <span>Cancel Order</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default OrdersView;
