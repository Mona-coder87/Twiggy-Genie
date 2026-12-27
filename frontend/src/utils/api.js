export const DEFAULT_USER_ID = "demo-user";

// Auth session token kept strictly in JS memory (never localStorage/sessionStorage)
let memoryAuthToken = null;

export function setAuthToken(token) {
  memoryAuthToken = token ? String(token) : null;
}

export function getAuthToken() {
  return memoryAuthToken;
}

function authHeaders(extra = {}) {
  const headers = { ...extra };
  if (memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }
  return headers;
}

async function parseJsonResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

/* ===========================
   CUSTOMER AUTHENTICATION
   =========================== */
export async function signupApi({ name, email, phone, city, password }) {
  const res = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, phone, city, password })
  });
  return parseJsonResponse(res);
}

export async function loginApi({ email, password }) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  return parseJsonResponse(res);
}

export async function logoutApi() {
  const res = await fetch("/api/auth/logout", {
    method: "POST",
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

export async function updateProfileApi({ name, phone, city }) {
  const res = await fetch("/api/auth/profile", {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ name, phone, city })
  });
  return parseJsonResponse(res);
}

/* ===========================
   DELIVERY ADDRESSES (PROTECTED)
   =========================== */
export async function fetchAddressesApi() {
  const res = await fetch("/api/addresses", {
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

export async function createAddressApi(payload) {
  const res = await fetch("/api/addresses", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload)
  });
  return parseJsonResponse(res);
}

export async function updateAddressApi(id, payload) {
  const res = await fetch(`/api/addresses/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload)
  });
  return parseJsonResponse(res);
}

export async function setDefaultAddressApi(id) {
  const res = await fetch(`/api/addresses/${encodeURIComponent(id)}/default`, {
    method: "POST",
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

export async function deleteAddressApi(id) {
  const res = await fetch(`/api/addresses/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

/* ===========================
   RESTAURANTS, MENUS & METADATA
   =========================== */
export async function fetchMetadata() {
  const res = await fetch("/api/restaurants/meta/filters");
  return parseJsonResponse(res);
}

export async function fetchRestaurants(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "All" && value !== false) {
      if (Array.isArray(value)) {
        if (value.length > 0) qs.append(key, value.join(","));
      } else {
        qs.append(key, String(value));
      }
    }
  });
  const res = await fetch(`/api/restaurants?${qs.toString()}`);
  return parseJsonResponse(res);
}

export async function fetchMenu(restaurantId, params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== false) {
      if (Array.isArray(value)) {
        if (value.length > 0) qs.append(key, value.join(","));
      } else {
        qs.append(key, String(value));
      }
    }
  });
  const res = await fetch(`/api/restaurants/${encodeURIComponent(restaurantId)}/menu?${qs.toString()}`);
  return parseJsonResponse(res);
}

/* ===========================
   CART & ORDERS
   =========================== */
export async function fetchCart(userId = DEFAULT_USER_ID) {
  const res = await fetch(`/api/cart/${encodeURIComponent(userId)}`, {
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

export async function addCartItem(dishId, quantity = 1, userId = DEFAULT_USER_ID) {
  const res = await fetch(`/api/cart/${encodeURIComponent(userId)}/add`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ dish_id: dishId, quantity })
  });
  return parseJsonResponse(res);
}

export async function updateCartItem(dishId, quantity, userId = DEFAULT_USER_ID) {
  const res = await fetch(`/api/cart/${encodeURIComponent(userId)}/update`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ dish_id: dishId, quantity })
  });
  return parseJsonResponse(res);
}

export async function removeCartItem(dishId, userId = DEFAULT_USER_ID) {
  const res = await fetch(
    `/api/cart/${encodeURIComponent(userId)}/remove/${encodeURIComponent(dishId)}`,
    { method: "DELETE", headers: authHeaders() }
  );
  return parseJsonResponse(res);
}

export async function clearCartApi(userId = DEFAULT_USER_ID) {
  const res = await fetch(`/api/cart/${encodeURIComponent(userId)}/clear`, {
    method: "DELETE",
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

export async function previewOrderApi(userId = DEFAULT_USER_ID, deliveryAddressId = null) {
  const res = await fetch(`/api/orders/${encodeURIComponent(userId)}/preview`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(deliveryAddressId ? { delivery_address_id: deliveryAddressId } : {})
  });
  return parseJsonResponse(res);
}

export async function placeOrderApi(confirmationId, userId = DEFAULT_USER_ID) {
  const res = await fetch(`/api/orders/${encodeURIComponent(userId)}/place`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ confirmation_id: confirmationId })
  });
  return parseJsonResponse(res);
}

export async function fetchUserOrders(userId = DEFAULT_USER_ID) {
  const res = await fetch(`/api/orders/user/${encodeURIComponent(userId)}`, {
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

export async function trackOrderApi(orderId) {
  const res = await fetch(`/api/orders/track/${encodeURIComponent(orderId)}`, {
    headers: authHeaders()
  });
  return parseJsonResponse(res);
}

export async function cancelOrderApi(orderId) {
  const res = await fetch(`/api/orders/cancel/${encodeURIComponent(orderId)}`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" })
  });
  return parseJsonResponse(res);
}

/* ===========================
   CHAT, MCP & EVALUATION
   =========================== */
export async function fetchChatStatus() {
  const res = await fetch("/api/chat/status");
  return parseJsonResponse(res);
}

export async function resetChatSession(userId = DEFAULT_USER_ID) {
  const res = await fetch("/api/chat/reset", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ userId })
  });
  return parseJsonResponse(res);
}

export async function streamChatMessage({ message, profile, userId = DEFAULT_USER_ID, onEvent }) {
  const res = await fetch("/api/chat/stream", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ message, profile, userId })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Chat request failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalEvent = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() || "";

    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith("data:")) continue;
      const jsonText = line.slice(5).trim();
      if (!jsonText) continue;
      try {
        const evt = JSON.parse(jsonText);
        if (onEvent) onEvent(evt);
        if (evt.type === "done") finalEvent = evt;
        if (evt.type === "error") throw new Error(evt.message || "Chat error");
      } catch (err) {
        if (err instanceof Error && err.message !== "Unexpected end of JSON input") {
          throw err;
        }
      }
    }
  }

  return finalEvent;
}

export async function fetchMcpTools() {
  const res = await fetch("/api/mcp/tools");
  return parseJsonResponse(res);
}

export async function fetchEvaluationReport() {
  const res = await fetch("/api/evaluation");
  return parseJsonResponse(res);
}

export function formatRupees(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}
