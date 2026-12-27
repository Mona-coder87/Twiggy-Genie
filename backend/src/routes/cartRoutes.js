const express = require("express");
const router = express.Router();

const {
  addToCart,
  viewCart,
  updateQuantity,
  removeFromCart,
  clearCart
} = require("../services/cartService");

function sanitizeUserId(raw) {
  return String(raw || "demo-user").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "demo-user";
}

// Add a dish
router.post("/:userId/add", (req, res) => {
  try {
    const { dish_id, quantity } = req.body || {};

    if (!dish_id) {
      return res.status(400).json({
        success: false,
        message: "dish_id is required"
      });
    }

    const cart = addToCart(
      sanitizeUserId(req.params.userId),
      dish_id,
      quantity === undefined ? 1 : Number(quantity)
    );

    res.json({ success: true, cart });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// View cart
router.get("/:userId", (req, res) => {
  res.json({
    success: true,
    cart: viewCart(sanitizeUserId(req.params.userId))
  });
});

// Update quantity
router.patch("/:userId/update", (req, res) => {
  try {
    const { dish_id, quantity } = req.body || {};

    if (!dish_id) {
      return res.status(400).json({
        success: false,
        message: "dish_id is required"
      });
    }

    const cart = updateQuantity(
      sanitizeUserId(req.params.userId),
      dish_id,
      Number(quantity)
    );

    res.json({ success: true, cart });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Remove dish
router.delete("/:userId/remove/:dishId", (req, res) => {
  try {
    const cart = removeFromCart(
      sanitizeUserId(req.params.userId),
      req.params.dishId
    );

    res.json({ success: true, cart });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Clear cart
router.delete("/:userId/clear", (req, res) => {
  res.json({
    success: true,
    cart: clearCart(sanitizeUserId(req.params.userId))
  });
});

module.exports = router;