const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  revokeToken,
  updateUserProfile,
  extractBearerToken,
  requireAuth
} = require("../services/authService");

// Lightweight in-memory rate limiter for auth attempts
const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 25;

function authRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }
  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    return res.status(429).json({
      success: false,
      message: "Too many authentication attempts. Please try again shortly."
    });
  }
  return next();
}

router.post("/signup", authRateLimit, (req, res) => {
  try {
    const result = registerUser(req.body || {});
    res.status(201).json({
      success: true,
      user: result.user,
      token: result.token,
      expires_at: result.expires_at
    });
  } catch (error) {
    res.status(error.status || 400).json({
      success: false,
      message: error.message
    });
  }
});

router.post("/login", authRateLimit, (req, res) => {
  try {
    const result = loginUser(req.body || {});
    res.json({
      success: true,
      user: result.user,
      token: result.token,
      expires_at: result.expires_at
    });
  } catch (error) {
    res.status(error.status || 401).json({
      success: false,
      message: error.message
    });
  }
});

router.post("/logout", (req, res) => {
  const token = extractBearerToken(req);
  if (token) revokeToken(token);
  res.json({ success: true, message: "Signed out successfully." });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ success: true, user: req.user });
});

router.patch("/profile", requireAuth, (req, res) => {
  try {
    const updated = updateUserProfile(req.user.id, req.body || {});
    res.json({ success: true, user: updated });
  } catch (error) {
    res.status(error.status || 400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
