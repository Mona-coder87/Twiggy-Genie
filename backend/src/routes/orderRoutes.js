const express = require("express");
const router = express.Router();

const {
  previewOrder,
  placeOrder,
  trackOrder,
  cancelOrder,
  listOrders
} = require("../services/orderService");

function sanitizeUserId(raw) {
  return String(raw || "demo-user").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "demo-user";
}

// List orders for a user
router.get("/user/:userId", (req, res) => {
  try {
    const userOrders = listOrders(sanitizeUserId(req.params.userId));
    res.json({
      success: true,
      count: userOrders.length,
      orders: userOrders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Preview order
router.post("/:userId/preview", (req, res) => {
  try {
    const preview = previewOrder(sanitizeUserId(req.params.userId));

    res.json({
      success: true,
      preview
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Place order
router.post("/:userId/place", (req, res) => {
  try {
    const { confirmation_id } = req.body || {};

    if (!confirmation_id || typeof confirmation_id !== "string") {
      return res.status(400).json({
        success: false,
        message: "confirmation_id is required"
      });
    }

    const order = placeOrder(
      sanitizeUserId(req.params.userId),
      confirmation_id.trim()
    );

    res.json({
      success: true,
      order
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Track order
router.get("/track/:orderId", (req, res) => {
  try {
    const order = trackOrder(req.params.orderId);

    res.json({
      success: true,
      order
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
});

// Cancel order
router.post("/cancel/:orderId", (req, res) => {
  try {
    const order = cancelOrder(req.params.orderId);

    res.json({
      success: true,
      message: "Order cancelled successfully",
      order
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
