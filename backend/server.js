const express = require("express");
const cors = require("cors");
require("dotenv").config();

const restaurantRoutes = require("./src/routes/restaurantRoutes");
const cartRoutes = require("./src/routes/cartRoutes");
const orderRoutes = require("./src/routes/orderRoutes");
const chatRoutes = require("./src/routes/chatRoutes");

const app = express();

app.use(cors({
  origin: "https://twiggy-genie-1-046t.onrender.com",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

app.use("/api/restaurants", restaurantRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/chat", chatRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Twiggy Genie Commerce API is running!"
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Twiggy Genie server running on port ${PORT}`);
});
