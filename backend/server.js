const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

// Bind to 3000 by default for AI Studio runtime compatibility
const PORT = Number(process.env.PORT) || 3000;
process.env.PORT = String(PORT);

// Generate an ephemeral per-process token when MCP_AUTH_TOKEN is not provided in env
if (!process.env.MCP_AUTH_TOKEN) {
  process.env.MCP_AUTH_TOKEN = crypto.randomBytes(32).toString("hex");
}

const restaurantRoutes = require("./src/routes/restaurantRoutes");
const cartRoutes = require("./src/routes/cartRoutes");
const orderRoutes = require("./src/routes/orderRoutes");
const chatRoutes = require("./src/routes/chatRoutes");
const authRoutes = require("./src/routes/authRoutes");
const addressRoutes = require("./src/routes/addressRoutes");
const { listMcpTools } = require("./src/mcpClient");
const { mountMcpServer } = require("../mcp-server/index");

const app = express();

app.use(cors({ origin: false }));
app.use(express.json({ limit: "256kb" }));

// Commerce, auth, address & chat API routes
app.use("/api/auth", authRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/chat", chatRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Twiggy Genie Commerce API is running!"
  });
});

// Live authenticated MCP tools discovery endpoint (calls /mcp with Bearer token)
app.get("/api/mcp/tools", async (req, res) => {
  try {
    const result = await listMcpTools();
    res.json({
      success: true,
      endpoint: "/mcp",
      auth: "Bearer token required",
      tools: result.tools || []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Latest saved evaluation report endpoint
app.get("/api/evaluation", (req, res) => {
  try {
    const evalPath = path.resolve(__dirname, "../evalution/evaluation-results.json");
    if (!fs.existsSync(evalPath)) {
      return res.json({ success: true, available: false, results: null });
    }
    const raw = JSON.parse(fs.readFileSync(evalPath, "utf8"));
    res.json({ success: true, available: true, results: raw });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Mount authenticated MCP server on the same Express port (/mcp)
mountMcpServer(app, {
  backendUrl: `http://127.0.0.1:${PORT}`,
  authToken: process.env.MCP_AUTH_TOKEN
});

// Serve built React frontend static assets
const frontendDist = path.resolve(__dirname, "../frontend/dist");
app.use(express.static(frontendDist));

// Express 5-compatible SPA fallback (avoids invalid "*" path syntax)
app.use((req, res, next) => {
  if (
    req.method !== "GET" ||
    req.path.startsWith("/api/") ||
    req.path === "/api" ||
    req.path.startsWith("/mcp")
  ) {
    return next();
  }
  res.sendFile(path.join(frontendDist, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Twiggy Genie server running on http://0.0.0.0:${PORT}`);
  console.log(`MCP endpoint: http://127.0.0.1:${PORT}/mcp`);
});