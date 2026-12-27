const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const stateDir = path.resolve(__dirname, "../../data");
const addressesFile = path.join(stateDir, "addresses.json");

const ALLOWED_LABELS = new Set(["Home", "Work", "Other"]);
const addressesByUser = new Map();

function loadAddresses() {
  try {
    if (!fs.existsSync(addressesFile)) return;
    const raw = JSON.parse(fs.readFileSync(addressesFile, "utf8"));
    for (const [userId, list] of Object.entries(raw || {})) {
      if (Array.isArray(list)) {
        addressesByUser.set(userId, list);
      }
    }
  } catch (error) {
    console.warn("Could not load persisted addresses:", error.message);
  }
}

function saveAddresses() {
  fs.mkdirSync(stateDir, { recursive: true });
  const obj = Object.fromEntries(addressesByUser.entries());
  fs.writeFileSync(addressesFile, JSON.stringify(obj, null, 2));
}

loadAddresses();

function getUserList(userId) {
  if (!addressesByUser.has(userId)) {
    addressesByUser.set(userId, []);
  }
  return addressesByUser.get(userId);
}

function validateAddressFields(input, isPartial = false) {
  const output = {};

  if (!isPartial || input.label !== undefined) {
    const label = String(input.label || "Home").trim();
    output.label = ALLOWED_LABELS.has(label) ? label : "Other";
  }

  if (!isPartial || input.recipient_name !== undefined) {
    const name = String(input.recipient_name || "").trim();
    if (name.length < 2 || name.length > 80) {
      throw new Error("Recipient name must be between 2 and 80 characters.");
    }
    output.recipient_name = name;
  }

  if (!isPartial || input.phone !== undefined) {
    const phone = String(input.phone || "").trim();
    if (!/^[0-9+\-\s]{7,18}$/.test(phone)) {
      throw new Error("Please enter a valid phone number for delivery.");
    }
    output.phone = phone;
  }

  if (!isPartial || input.street !== undefined) {
    const street = String(input.street || "").trim();
    if (street.length < 5 || street.length > 180) {
      throw new Error("Street address must be between 5 and 180 characters.");
    }
    output.street = street;
  }

  if (!isPartial || input.landmark !== undefined) {
    output.landmark = String(input.landmark || "").trim().slice(0, 120);
  }

  if (!isPartial || input.city !== undefined) {
    const city = String(input.city || "").trim();
    if (city.length < 2 || city.length > 60) {
      throw new Error("Please enter a valid city.");
    }
    output.city = city;
  }

  if (!isPartial || input.pincode !== undefined) {
    const pincode = String(input.pincode || "").trim();
    if (!/^[0-9]{6}$/.test(pincode)) {
      throw new Error("Please enter a valid 6-digit pincode.");
    }
    output.pincode = pincode;
  }

  if (input.is_default !== undefined) {
    output.is_default = Boolean(input.is_default);
  }

  return output;
}

function listAddresses(userId) {
  const list = getUserList(userId);
  return [...list].sort((a, b) => Number(b.is_default) - Number(a.is_default));
}

function getAddressByIdForUser(userId, addressId) {
  const list = getUserList(userId);
  return list.find((a) => a.id === addressId) || null;
}

function createAddress(userId, payload) {
  const fields = validateAddressFields(payload || {}, false);
  const list = getUserList(userId);

  const shouldBeDefault = list.length === 0 || fields.is_default === true;
  if (shouldBeDefault) {
    for (const addr of list) addr.is_default = false;
  }

  const now = new Date().toISOString();
  const address = {
    id: `addr_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
    user_id: userId,
    label: fields.label,
    recipient_name: fields.recipient_name,
    phone: fields.phone,
    street: fields.street,
    landmark: fields.landmark || "",
    city: fields.city,
    pincode: fields.pincode,
    is_default: shouldBeDefault,
    created_at: now,
    updated_at: now
  };

  list.push(address);
  saveAddresses();
  return address;
}

function updateAddress(userId, addressId, payload) {
  const list = getUserList(userId);
  const address = list.find((a) => a.id === addressId);
  if (!address) {
    const err = new Error("Address not found.");
    err.status = 404;
    throw err;
  }

  const fields = validateAddressFields(payload || {}, true);

  if (fields.is_default === true) {
    for (const item of list) item.is_default = false;
  }

  Object.assign(address, fields, { updated_at: new Date().toISOString() });
  saveAddresses();
  return address;
}

function setDefaultAddress(userId, addressId) {
  const list = getUserList(userId);
  const target = list.find((a) => a.id === addressId);
  if (!target) {
    const err = new Error("Address not found.");
    err.status = 404;
    throw err;
  }

  for (const item of list) {
    item.is_default = item.id === addressId;
  }
  target.updated_at = new Date().toISOString();
  saveAddresses();
  return target;
}

function deleteAddress(userId, addressId) {
  const list = getUserList(userId);
  const idx = list.findIndex((a) => a.id === addressId);
  if (idx === -1) {
    const err = new Error("Address not found.");
    err.status = 404;
    throw err;
  }

  const [removed] = list.splice(idx, 1);
  if (removed.is_default && list.length > 0) {
    list[0].is_default = true;
  }
  saveAddresses();
  return listAddresses(userId);
}

module.exports = {
  listAddresses,
  getAddressByIdForUser,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress
};
