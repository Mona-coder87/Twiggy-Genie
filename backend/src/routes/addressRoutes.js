const express = require("express");
const router = express.Router();

const { requireAuth } = require("../services/authService");
const {
  listAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress
} = require("../services/addressService");

// All address routes strictly require authenticated user session
router.use(requireAuth);

router.get("/", (req, res) => {
  res.json({
    success: true,
    addresses: listAddresses(req.user.id)
  });
});

router.post("/", (req, res) => {
  try {
    const address = createAddress(req.user.id, req.body || {});
    res.status(201).json({
      success: true,
      address,
      addresses: listAddresses(req.user.id)
    });
  } catch (error) {
    res.status(error.status || 400).json({
      success: false,
      message: error.message
    });
  }
});

router.patch("/:id", (req, res) => {
  try {
    const address = updateAddress(req.user.id, req.params.id, req.body || {});
    res.json({
      success: true,
      address,
      addresses: listAddresses(req.user.id)
    });
  } catch (error) {
    res.status(error.status || 400).json({
      success: false,
      message: error.message
    });
  }
});

router.post("/:id/default", (req, res) => {
  try {
    const address = setDefaultAddress(req.user.id, req.params.id);
    res.json({
      success: true,
      address,
      addresses: listAddresses(req.user.id)
    });
  } catch (error) {
    res.status(error.status || 400).json({
      success: false,
      message: error.message
    });
  }
});

router.delete("/:id", (req, res) => {
  try {
    const addresses = deleteAddress(req.user.id, req.params.id);
    res.json({
      success: true,
      addresses
    });
  } catch (error) {
    res.status(error.status || 400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
