const express = require("express");
const router = express.Router();

const {
  generateReply,
  resetSession,
  isGeminiConfigured
} = require("../geminiService");

function sanitizeUserId(raw) {
  return String(raw || "demo-user").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "demo-user";
}

// Status check (reports active engine mode without exposing any key)
router.get("/status", (req, res) => {
  res.json({
    success: true,
    geminiConfigured: isGeminiConfigured(),
    engine: isGeminiConfigured() ? "gemini-helium" : "mcp-direct"
  });
});

// Reset chat session memory
router.post("/reset", (req, res) => {
  const userId = sanitizeUserId(req.body?.userId);
  resetSession(userId);
  res.json({ success: true, message: "Conversation reset" });
});

// Standard JSON chat endpoint
router.post("/", async (req, res) => {
  try {
    const { message, userId, evaluationMode, profile } = req.body || {};

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message"
      });
    }

    const safeUserId =
      evaluationMode === true && typeof userId === "string"
        ? sanitizeUserId(userId)
        : sanitizeUserId(userId || "demo-user");

    const result = await generateReply(message.trim(), {
      userId: safeUserId,
      allowOrderPlacement: evaluationMode !== true,
      profile
    });

    res.json({
      success: true,
      reply: result.reply,
      toolCalls: result.toolCalls || [],
      engine: result.engine,
      suggestedDishes: result.suggestedDishes || [],
      suggestedRestaurants: result.suggestedRestaurants || []
    });
  } catch (error) {
    console.error("Chat Error:", error.message);

    res.status(500).json({
      success: false,
      message: error.message || "Unable to generate AI response."
    });
  }
});

// SSE streaming chat endpoint (streams real MCP tool activity + response)
router.post("/stream", async (req, res) => {
  const { message, userId, profile } = req.body || {};

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      success: false,
      message: "Please enter a message"
    });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  if (typeof res.flushHeaders === "function") res.flushHeaders();

  const sendEvent = payload => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const safeUserId = sanitizeUserId(userId || "demo-user");
    const result = await generateReply(message.trim(), {
      userId: safeUserId,
      allowOrderPlacement: true,
      profile,
      onEvent: sendEvent
    });

    sendEvent({
      type: "done",
      reply: result.reply,
      toolCalls: result.toolCalls || [],
      engine: result.engine,
      suggestedDishes: result.suggestedDishes || [],
      suggestedRestaurants: result.suggestedRestaurants || []
    });
  } catch (error) {
    sendEvent({
      type: "error",
      message: error.message || "Unable to generate AI response."
    });
  } finally {
    res.end();
  }
});

module.exports = router;
