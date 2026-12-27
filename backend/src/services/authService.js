const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const stateDir = path.resolve(__dirname, "../../data");
const usersFile = path.join(stateDir, "users.json");
const sessionsFile = path.join(stateDir, "sessions.json");

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const usersById = new Map();
const userIdByEmail = new Map();
const sessionsByHash = new Map();

function hashToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken || "")).digest("hex");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string" || !storedHash.includes(":")) {
    return false;
  }
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    city: user.city || "Bengaluru",
    created_at: user.created_at
  };
}

function loadAuthState() {
  try {
    if (fs.existsSync(usersFile)) {
      const rawUsers = JSON.parse(fs.readFileSync(usersFile, "utf8"));
      for (const user of Object.values(rawUsers || {})) {
        if (user && user.id && user.email) {
          usersById.set(user.id, user);
          userIdByEmail.set(user.email.toLowerCase(), user.id);
        }
      }
    }
    if (fs.existsSync(sessionsFile)) {
      const rawSessions = JSON.parse(fs.readFileSync(sessionsFile, "utf8"));
      const now = Date.now();
      for (const [tokenHash, session] of Object.entries(rawSessions || {})) {
        if (session && session.user_id && session.expires_at > now) {
          sessionsByHash.set(tokenHash, session);
        }
      }
    }
  } catch (error) {
    console.warn("Could not load auth state:", error.message);
  }
}

function saveUsers() {
  fs.mkdirSync(stateDir, { recursive: true });
  const obj = Object.fromEntries(usersById.entries());
  fs.writeFileSync(usersFile, JSON.stringify(obj, null, 2));
}

function saveSessions() {
  fs.mkdirSync(stateDir, { recursive: true });
  const now = Date.now();
  for (const [tokenHash, session] of sessionsByHash.entries()) {
    if (!session || session.expires_at <= now) {
      sessionsByHash.delete(tokenHash);
    }
  }
  const obj = Object.fromEntries(sessionsByHash.entries());
  fs.writeFileSync(sessionsFile, JSON.stringify(obj, null, 2));
}

loadAuthState();

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function createSessionForUser(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  sessionsByHash.set(tokenHash, {
    user_id: userId,
    created_at: new Date().toISOString(),
    expires_at: expiresAt
  });
  saveSessions();
  return { token, expires_at: new Date(expiresAt).toISOString() };
}

function registerUser({ name, email, phone, city, password }) {
  const cleanName = String(name || "").trim();
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = String(phone || "").trim();
  const cleanCity = String(city || "Bengaluru").trim() || "Bengaluru";
  const rawPassword = String(password || "");

  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new Error("Full name must be between 2 and 80 characters.");
  }
  if (!isValidEmail(cleanEmail)) {
    throw new Error("Please enter a valid email address.");
  }
  if (rawPassword.length < 8 || rawPassword.length > 128) {
    throw new Error("Password must be at least 8 characters long.");
  }
  if (cleanPhone && !/^[0-9+\-\s]{7,18}$/.test(cleanPhone)) {
    throw new Error("Please enter a valid phone number.");
  }
  if (userIdByEmail.has(cleanEmail)) {
    const err = new Error("An account with this email already exists.");
    err.status = 409;
    throw err;
  }

  const user = {
    id: `cust_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    city: cleanCity.slice(0, 60),
    password_hash: hashPassword(rawPassword),
    created_at: new Date().toISOString()
  };

  usersById.set(user.id, user);
  userIdByEmail.set(cleanEmail, user.id);
  saveUsers();

  const session = createSessionForUser(user.id);
  return {
    user: toPublicUser(user),
    token: session.token,
    expires_at: session.expires_at
  };
}

function loginUser({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  const rawPassword = String(password || "");

  if (!isValidEmail(cleanEmail) || !rawPassword) {
    const err = new Error("Email and password are required.");
    err.status = 400;
    throw err;
  }

  const userId = userIdByEmail.get(cleanEmail);
  const user = userId ? usersById.get(userId) : null;

  if (!user || !verifyPassword(rawPassword, user.password_hash)) {
    const err = new Error("Invalid email or password.");
    err.status = 401;
    throw err;
  }

  const session = createSessionForUser(user.id);
  return {
    user: toPublicUser(user),
    token: session.token,
    expires_at: session.expires_at
  };
}

function getUserByToken(rawToken) {
  if (!rawToken || typeof rawToken !== "string") return null;
  const tokenHash = hashToken(rawToken);
  const session = sessionsByHash.get(tokenHash);
  if (!session) return null;
  if (session.expires_at <= Date.now()) {
    sessionsByHash.delete(tokenHash);
    saveSessions();
    return null;
  }
  const user = usersById.get(session.user_id);
  return toPublicUser(user);
}

function revokeToken(rawToken) {
  if (!rawToken || typeof rawToken !== "string") return;
  const tokenHash = hashToken(rawToken);
  if (sessionsByHash.delete(tokenHash)) {
    saveSessions();
  }
}

function updateUserProfile(userId, { name, phone, city }) {
  const user = usersById.get(userId);
  if (!user) {
    const err = new Error("Account not found.");
    err.status = 404;
    throw err;
  }

  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new Error("Full name must be between 2 and 80 characters.");
    }
    user.name = cleanName;
  }

  if (phone !== undefined) {
    const cleanPhone = String(phone).trim();
    if (cleanPhone && !/^[0-9+\-\s]{7,18}$/.test(cleanPhone)) {
      throw new Error("Please enter a valid phone number.");
    }
    user.phone = cleanPhone;
  }

  if (city !== undefined) {
    const cleanCity = String(city).trim();
    if (cleanCity.length >= 2 && cleanCity.length <= 60) {
      user.city = cleanCity;
    }
  }

  saveUsers();
  return toPublicUser(user);
}

function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  const user = getUserByToken(token);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Please sign in to access this feature."
    });
  }
  req.user = user;
  req.authToken = token;
  return next();
}

function optionalAuth(req, res, next) {
  const token = extractBearerToken(req);
  const user = getUserByToken(token);
  if (user) {
    req.user = user;
    req.authToken = token;
  }
  return next();
}

module.exports = {
  registerUser,
  loginUser,
  getUserByToken,
  revokeToken,
  updateUserProfile,
  extractBearerToken,
  requireAuth,
  optionalAuth
};
