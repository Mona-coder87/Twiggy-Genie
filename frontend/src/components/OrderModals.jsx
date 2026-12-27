import { useState } from "react";
import { CheckCircle2, AlertTriangle, Clock, X, RefreshCw, ShieldCheck, MapPin } from "lucide-react";
import { formatRupees } from "../utils/api";

const ORDER_STEPS = [
  { key: "PLACED", label: "Order Placed" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "PREPARING", label: "Preparing" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { key: "DELIVERED", label: "Delivered" }
];

export function OrderPreviewModal({
  preview,
  user,
  addresses = [],
  selectedAddressId,
  onSelectAddress,
  onManageAddresses,
  onOpenAuth,
  loadingPlace,
  onConfirmPlace,
  onClose
}) {
  const [acknowledgedHighValue, setAcknowledgedHighValue] = useState(false);

  if (!preview) return null;

  const needsExtraConfirm = Boolean(preview.high_value_order);
  const canConfirm = !needsExtraConfirm || acknowledgedHighValue;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Review your order">
      <div className="modal-card">
        <div className="modal-stage-strip" aria-hidden="true">
          <span className="stage-step is-active">1. Preview</span>
          <span className="stage-divider" />
          <span className="stage-step">2. Confirm</span>
          <span className="stage-divider" />
          <span className="stage-step">3. Placed</span>
        </div>

        <div className="modal-head">
          <div>
            <h2>Review Your Order</h2>
            <p className="modal-sub">
              {preview.restaurant} · {preview.city}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Delivery Address Selector */}
        <div className="checkout-address-box">
          <div className="checkout-address-head">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <MapPin size={14} />
              Delivery Address
            </span>
            {user ? (
              <button type="button" className="btn-text-muted" onClick={onManageAddresses}>
                Manage
              </button>
            ) : (
              <button type="button" className="btn-text-muted" onClick={onOpenAuth}>
                Sign in to save
              </button>
            )}
          </div>

          {user && addresses.length > 0 ? (
            <select
              className="field-select"
              style={{ height: 40, fontSize: 13 }}
              value={selectedAddressId || ""}
              onChange={(e) => onSelectAddress(e.target.value)}
              aria-label="Choose delivery address"
            >
              {addresses.map((addr) => (
                <option key={addr.id} value={addr.id}>
                  {addr.label} — {addr.street}, {addr.city} ({addr.pincode})
                </option>
              ))}
            </select>
          ) : (
            <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
              {user
                ? "No saved address yet. Add one in Delivery Addresses to attach it to your order."
                : "Ordering in guest explorer mode. Sign in to attach a saved delivery address."}
            </span>
          )}
        </div>

        <div className="modal-items">
          {(preview.items || []).map((item) => (
            <div className="modal-item-row" key={item.dish_id}>
              <span>
                {item.name} × {item.quantity}
              </span>
              <strong className="num">{formatRupees(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>

        <div className="price-breakdown">
          <div className="breakdown-row">
            <span>Subtotal</span>
            <span className="num">{formatRupees(preview.subtotal)}</span>
          </div>
          <div className="breakdown-row">
            <span>Delivery fee</span>
            <span className="num">
              {preview.delivery_fee === 0 ? "Free" : formatRupees(preview.delivery_fee)}
            </span>
          </div>
          <div className="breakdown-row">
            <span>GST (5%)</span>
            <span className="num">{formatRupees(preview.taxes)}</span>
          </div>
          <div className="breakdown-row total-row">
            <span>Total to Pay</span>
            <strong className="num">{formatRupees(preview.total)}</strong>
          </div>
        </div>

        <div className="meta-box">
          <div className="meta-line">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Clock size={14} />
              Estimated delivery
            </span>
            <strong>~{preview.eta_minutes} mins</strong>
          </div>
          <div className="meta-line">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={14} />
              Confirmation ID
            </span>
            <code className="mono">{preview.confirmation_id}</code>
          </div>
          <div className="meta-note">
            Preview expires in 5 minutes. Your order has not been placed yet.
          </div>
        </div>

        {needsExtraConfirm && (
          <label className="high-value-check">
            <input
              type="checkbox"
              checked={acknowledgedHighValue}
              onChange={(e) => setAcknowledgedHighValue(e.target.checked)}
            />
            <span>
              <AlertTriangle size={14} className="inline-icon" />
              This order exceeds ₹2,000 ({formatRupees(preview.total)}). I explicitly confirm placing this high-value order.
            </span>
          </label>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Go Back
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={loadingPlace || !canConfirm}
            onClick={onConfirmPlace}
          >
            {loadingPlace ? "Placing Order..." : `Confirm & Pay ${formatRupees(preview.total)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OrderSuccessModal({ order, onTrack, onClose, loadingTrack }) {
  if (!order) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Order placed">
      <div className="modal-card">
        <div className="modal-stage-strip" aria-hidden="true">
          <span className="stage-step is-done">1. Preview</span>
          <span className="stage-divider" />
          <span className="stage-step is-done">2. Confirm</span>
          <span className="stage-divider" />
          <span className="stage-step is-active">3. Placed</span>
        </div>

        <div className="success-head">
          <div className="success-icon-circle">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <h2>Order Placed Successfully</h2>
            <p className="modal-sub">
              Confirmed with {order.restaurant_name || "partner restaurant"}
            </p>
          </div>
        </div>

        <div className="modal-items">
          {(order.items || []).map((item, idx) => (
            <div className="modal-item-row" key={item.dish_id || idx}>
              <span>
                {item.name} × {item.quantity}
              </span>
              <strong className="num">{formatRupees(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>

        {order.delivery_address && (
          <div className="checkout-address-box">
            <div className="checkout-address-head">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MapPin size={14} />
                Delivering to {order.delivery_address.label}
              </span>
            </div>
            <span style={{ fontSize: 12.5, color: "var(--ink-secondary)" }}>
              {order.delivery_address.recipient_name} · {order.delivery_address.street}, {order.delivery_address.city} — {order.delivery_address.pincode}
            </span>
          </div>
        )}

        <div className="price-breakdown">
          <div className="breakdown-row total-row">
            <span>Total Paid</span>
            <strong className="num">{formatRupees(order.total)}</strong>
          </div>
        </div>

        <div className="meta-box">
          <div className="meta-line">
            <span>Order ID</span>
            <code className="mono">{order.order_id}</code>
          </div>
          <div className="meta-line">
            <span>Status</span>
            <strong>{order.status}</strong>
          </div>
          <div className="meta-line">
            <span>Estimated Delivery</span>
            <strong>~{order.eta_minutes || 28} mins</strong>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Continue Exploring
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={loadingTrack}
            onClick={() => onTrack(order.order_id)}
          >
            {loadingTrack ? "Loading..." : "Track Order"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OrderTrackingModal({
  order,
  loadingTrack,
  loadingCancel,
  onRefresh,
  onCancel,
  onClose
}) {
  if (!order) return null;

  const isCancelled = order.status === "CANCELLED";
  const currentIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
  const canCancel = ["PLACED", "ACCEPTED"].includes(order.status);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Track order">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h2>Track Order</h2>
            <p className="modal-sub">
              {order.restaurant_name || "Twiggy Partner"} · <code className="mono">{order.order_id.slice(0, 8)}...</code>
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {isCancelled ? (
          <div className="cancelled-banner">
            <strong>Order Cancelled</strong>
            <p>
              Cancelled on{" "}
              {order.cancelled_at
                ? new Date(order.cancelled_at).toLocaleString()
                : "recently"}
              .
            </p>
          </div>
        ) : (
          <div className="tracking-timeline">
            {ORDER_STEPS.map((step, idx) => {
              const done = idx <= currentIdx;
              const current = idx === currentIdx;
              return (
                <div
                  key={step.key}
                  className={`timeline-step ${done ? "is-done" : ""} ${current ? "is-current" : ""}`}
                >
                  <div className="step-marker">{done ? "✓" : idx + 1}</div>
                  <div className="step-text">
                    <strong>{step.label}</strong>
                    {current && <span>Current status</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {order.delivery_address && (
          <div className="checkout-address-box">
            <div className="checkout-address-head">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MapPin size={14} />
                Delivery Address ({order.delivery_address.label})
              </span>
            </div>
            <span style={{ fontSize: 12.5, color: "var(--ink-secondary)" }}>
              {order.delivery_address.street}, {order.delivery_address.city} — {order.delivery_address.pincode}
            </span>
          </div>
        )}

        <div className="meta-box">
          <div className="meta-line">
            <span>Order ID</span>
            <code className="mono">{order.order_id}</code>
          </div>
          <div className="meta-line">
            <span>Total</span>
            <strong className="num">{formatRupees(order.total)}</strong>
          </div>
          <div className="meta-line">
            <span>Estimated Delivery</span>
            <strong>~{order.eta_minutes || 28} mins</strong>
          </div>
        </div>

        <div className="modal-actions">
          {canCancel && (
            <button
              type="button"
              className="btn-danger-outline"
              disabled={loadingCancel}
              onClick={() => onCancel(order.order_id)}
            >
              {loadingCancel ? "Cancelling..." : "Cancel Order"}
            </button>
          )}
          <button
            type="button"
            className="btn-primary"
            disabled={loadingTrack}
            onClick={() => onRefresh(order.order_id)}
          >
            <RefreshCw size={14} />
            <span>{loadingTrack ? "Refreshing..." : "Refresh Status"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
