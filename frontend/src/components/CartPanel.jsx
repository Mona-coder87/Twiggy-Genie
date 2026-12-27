import { ShoppingBag, Plus, Minus, Trash2, Clock, X, AlertTriangle } from "lucide-react";
import { formatRupees } from "../utils/api";

function CartPanel({
  cart,
  open,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPreviewOrder,
  loadingPreview
}) {
  const items = cart?.items || [];
  const hasItems = items.length > 0;

  return (
    <aside className={`cart-drawer ${open ? "is-open" : ""}`} aria-label="Shopping Cart">
      <div className="cart-header">
        <div>
          <h2>Your Cart</h2>
          <p className="cart-subtitle">
            {hasItems
              ? `${cart.item_count} ${cart.item_count === 1 ? "item" : "items"} · ${cart.restaurant_name}`
              : "No items added yet"}
          </p>
        </div>
        <div className="cart-header-actions">
          {hasItems && (
            <button
              type="button"
              className="btn-text-muted"
              onClick={onClearCart}
              title="Clear cart"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={onClose}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="cart-body">
        {!hasItems ? (
          <div className="cart-empty">
            <div className="empty-icon-wrap">
              <ShoppingBag size={24} />
            </div>
            <h3>Your cart is empty</h3>
            <p>
              Ask Twiggy Genie for recommendations or browse restaurants to add dishes.
            </p>
          </div>
        ) : (
          <>
            {cart.free_delivery_remaining > 0 ? (
              <div className="delivery-hint">
                Add <strong className="num">{formatRupees(cart.free_delivery_remaining)}</strong> more for free delivery.
              </div>
            ) : (
              <div className="delivery-hint free">
                Free delivery unlocked on this order.
              </div>
            )}

            <div className="cart-items-list">
              {items.map((item) => {
                const dietLabel = item.jain_friendly
                  ? "Jain"
                  : item.veg_type === "veg"
                  ? "Veg"
                  : item.veg_type === "egg"
                  ? "Egg"
                  : "Non-Veg";

                return (
                  <div className="cart-row" key={item.dish_id}>
                    <div className="cart-row-info">
                      <div className="cart-row-title">{item.name}</div>
                      <div className="cart-row-meta">
                        <span>{dietLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="num">{formatRupees(item.price)} each</span>
                      </div>
                      <div className="cart-row-controls">
                        <div className="qty-stepper">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.dish_id, item.quantity - 1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus size={13} />
                          </button>
                          <span className="num">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.dish_id, item.quantity + 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="remove-item-btn"
                          onClick={() => onRemoveItem(item.dish_id)}
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                    <div className="cart-row-price num">
                      {formatRupees(item.price * item.quantity)}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="cart-footer">
        {hasItems && (
          <>
            <div className="price-breakdown">
              <div className="breakdown-row">
                <span>Subtotal</span>
                <span className="num">{formatRupees(cart.subtotal)}</span>
              </div>
              <div className="breakdown-row">
                <span>Delivery fee</span>
                <span className="num">
                  {cart.delivery_fee === 0 ? "Free" : formatRupees(cart.delivery_fee)}
                </span>
              </div>
              <div className="breakdown-row">
                <span>Taxes (5% GST)</span>
                <span className="num">{formatRupees(cart.taxes)}</span>
              </div>
              <div className="breakdown-row total-row">
                <span>Total</span>
                <strong className="num">{formatRupees(cart.total)}</strong>
              </div>
            </div>

            <div className="eta-line">
              <Clock size={14} />
              <span>Estimated delivery ~{cart.eta_minutes} mins</span>
            </div>

            {cart.high_value_order && (
              <div className="inline-warning">
                <AlertTriangle size={15} />
                <span>Orders above ₹2,000 require extra confirmation before placing.</span>
              </div>
            )}
          </>
        )}

        <button
          type="button"
          className="btn-primary full-width"
          disabled={!hasItems || loadingPreview}
          onClick={onPreviewOrder}
        >
          {loadingPreview ? "Preparing preview..." : "Review Order"}
        </button>

        <p className="cart-footnote">
          Explicit confirmation is always required before placing an order.
        </p>
      </div>
    </aside>
  );
}

export default CartPanel;
