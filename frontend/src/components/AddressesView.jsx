import { useState } from "react";
import {
  MapPin,
  Plus,
  Home,
  Briefcase,
  Bookmark,
  Star,
  Pencil,
  Trash2,
  X,
  Lock
} from "lucide-react";

const EMPTY_FORM = {
  label: "Home",
  recipient_name: "",
  phone: "",
  street: "",
  landmark: "",
  city: "Bengaluru",
  pincode: "",
  is_default: false
};

function labelIcon(label) {
  if (label === "Home") return Home;
  if (label === "Work") return Briefcase;
  return Bookmark;
}

function AddressFormModal({
  initialAddress,
  user,
  cities,
  saving,
  onSave,
  onClose
}) {
  const [form, setForm] = useState(() => {
    if (initialAddress) {
      return {
        label: initialAddress.label || "Home",
        recipient_name: initialAddress.recipient_name || "",
        phone: initialAddress.phone || "",
        street: initialAddress.street || "",
        landmark: initialAddress.landmark || "",
        city: initialAddress.city || "Bengaluru",
        pincode: initialAddress.pincode || "",
        is_default: Boolean(initialAddress.is_default)
      };
    }
    return {
      ...EMPTY_FORM,
      recipient_name: user?.name || "",
      phone: user?.phone || "",
      city: user?.city || cities[0] || "Bengaluru"
    };
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.recipient_name.trim().length < 2) {
      setError("Please enter a recipient name.");
      return;
    }
    if (!/^[0-9+\-\s]{7,18}$/.test(form.phone.trim())) {
      setError("Please enter a valid contact phone number.");
      return;
    }
    if (form.street.trim().length < 5) {
      setError("Please enter a complete street address.");
      return;
    }
    if (!/^[0-9]{6}$/.test(form.pincode.trim())) {
      setError("Please enter a valid 6-digit pincode.");
      return;
    }

    try {
      await onSave(form);
    } catch (err) {
      setError(err.message || "Could not save address.");
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Save delivery address">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h2>{initialAddress ? "Edit Delivery Address" : "Add Delivery Address"}</h2>
            <p className="modal-sub">Used for seamless checkout and order receipts.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label>Address Label</label>
            <div className="label-picker" role="group" aria-label="Choose address label">
              {["Home", "Work", "Other"].map((option) => {
                const Icon = labelIcon(option);
                return (
                  <button
                    key={option}
                    type="button"
                    className={form.label === option ? "is-active" : ""}
                    onClick={() => setForm((prev) => ({ ...prev, label: option }))}
                  >
                    <Icon size={14} />
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="addr-recipient">Recipient Name</label>
              <input
                id="addr-recipient"
                className="field-input"
                type="text"
                value={form.recipient_name}
                onChange={(e) => setForm((prev) => ({ ...prev, recipient_name: e.target.value }))}
                placeholder="Full name"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="addr-phone">Phone Number</label>
              <input
                id="addr-phone"
                className="field-input"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="98765 43210"
                required
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="addr-street">Street Address / Flat / Building</label>
            <input
              id="addr-street"
              className="field-input"
              type="text"
              value={form.street}
              onChange={(e) => setForm((prev) => ({ ...prev, street: e.target.value }))}
              placeholder="Flat 402, Sapphire Heights, Indiranagar"
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="addr-landmark">Landmark (Optional)</label>
            <input
              id="addr-landmark"
              className="field-input"
              type="text"
              value={form.landmark}
              onChange={(e) => setForm((prev) => ({ ...prev, landmark: e.target.value }))}
              placeholder="Near Metro Station"
            />
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="addr-city">City</label>
              <select
                id="addr-city"
                className="field-select"
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="addr-pincode">Pincode</label>
              <input
                id="addr-pincode"
                className="field-input num"
                type="text"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm((prev) => ({ ...prev, pincode: e.target.value.replace(/\D/g, "") }))}
                placeholder="560038"
                required
              />
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm((prev) => ({ ...prev, is_default: e.target.checked }))}
            />
            <span>Set as my default delivery address</span>
          </label>

          {error && <div className="form-error" role="alert">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : initialAddress ? "Update Address" : "Save Address"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddressesView({
  user,
  addresses = [],
  cities = ["Bengaluru", "Chennai", "Delhi", "Hyderabad", "Mumbai", "Pune"],
  loading,
  onOpenAuth,
  onCreateAddress,
  onUpdateAddress,
  onSetDefault,
  onDeleteAddress
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <div className="addresses-view">
        <div className="section-head">
          <h2>Delivery Addresses</h2>
          <p>Save your home, office, and favourite drop-off locations for faster checkout.</p>
        </div>

        <div className="empty-panel">
          <div className="empty-icon-wrap">
            <Lock size={24} />
          </div>
          <h3>Sign in to manage delivery addresses</h3>
          <p>
            Create a customer account or sign in to securely store personal delivery addresses and attach them directly to your orders.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
            <button type="button" className="btn-primary" onClick={() => onOpenAuth("signup")}>
              Create Account
            </button>
            <button type="button" className="btn-secondary" onClick={() => onOpenAuth("login")}>
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSave = async (form) => {
    setSaving(true);
    try {
      if (editingAddress) {
        await onUpdateAddress(editingAddress.id, form);
      } else {
        await onCreateAddress(form);
      }
      setModalOpen(false);
      setEditingAddress(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="addresses-view">
      <div className="section-head-row">
        <div>
          <h2>Delivery Addresses</h2>
          <p>Manage saved locations for {user.name}.</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setEditingAddress(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>Add Address</span>
        </button>
      </div>

      {loading && <div className="state-message">Loading saved addresses...</div>}

      {!loading && addresses.length === 0 && (
        <div className="empty-panel">
          <div className="empty-icon-wrap">
            <MapPin size={24} />
          </div>
          <h3>No saved addresses yet</h3>
          <p>Add your home or office address so it’s automatically ready when you review an order.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setEditingAddress(null);
              setModalOpen(true);
            }}
          >
            <Plus size={15} />
            <span>Add First Address</span>
          </button>
        </div>
      )}

      {!loading && addresses.length > 0 && (
        <div className="address-grid">
          {addresses.map((addr) => {
            const Icon = labelIcon(addr.label);
            return (
              <div
                className={`address-card ${addr.is_default ? "is-default" : ""}`}
                key={addr.id}
              >
                <div className="address-card-head">
                  <div className="address-label-group">
                    <span className="address-icon-box" aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <strong>{addr.label}</strong>
                  </div>
                  {addr.is_default && (
                    <span className="default-gold-badge">
                      <Star size={10} fill="#A47634" color="#A47634" />
                      <span>Default</span>
                    </span>
                  )}
                </div>

                <div className="address-recipient">
                  {addr.recipient_name} · <span className="num">{addr.phone}</span>
                </div>

                <p className="address-lines">
                  {addr.street}
                  {addr.landmark ? `, ${addr.landmark}` : ""}
                  <br />
                  {addr.city} — <span className="num">{addr.pincode}</span>
                </p>

                <div className="address-card-actions">
                  {!addr.is_default && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "7px 11px", fontSize: 12 }}
                      onClick={() => onSetDefault(addr.id)}
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: "7px 11px", fontSize: 12 }}
                    onClick={() => {
                      setEditingAddress(addr);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil size={12} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="btn-danger-outline"
                    style={{ padding: "7px 11px", fontSize: 12 }}
                    onClick={() => onDeleteAddress(addr.id)}
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <AddressFormModal
          initialAddress={editingAddress}
          user={user}
          cities={cities}
          saving={saving}
          onSave={handleSave}
          onClose={() => {
            setModalOpen(false);
            setEditingAddress(null);
          }}
        />
      )}
    </div>
  );
}

export default AddressesView;
