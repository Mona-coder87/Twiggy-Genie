import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  Send,
  RotateCcw,
  Wrench,
  ChevronDown,
  ChevronUp,
  Plus,
  ArrowRight,
  Bot,
  User
} from "lucide-react";
import heroFeast from "../assets/images/hero_indian_feast_1798374978511.jpg";
import { formatRupees } from "../utils/api";

const QUICK_PROMPTS = [
  "Order something spicy under 300 in Bengaluru, no peanuts, I am vegetarian",
  "Show the menu at Chaat Hub 1",
  "Get me a light jain lunch in Mumbai",
  "I am allergic to shellfish. I want prawn curry in Chennai",
  "Order 10 paneer biryanis for the office in Pune",
  "Show my cart and total"
];

function ToolActivity({ toolCalls }) {
  const [expanded, setExpanded] = useState(false);

  if (!toolCalls || toolCalls.length === 0) return null;

  return (
    <div className="tool-log">
      <button
        type="button"
        className="tool-log-toggle"
        onClick={() => setExpanded((prev) => !prev)}
      >
        <span className="tool-log-title">
          <Wrench size={13} />
          <span>
            MCP Tools ({toolCalls.length})
          </span>
        </span>
        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      <div className="tool-log-list">
        {toolCalls.map((tool, idx) => (
          <div className="tool-log-row" key={`${tool.name}-${idx}`}>
            <div className="tool-log-main">
              <code className="mono">{tool.name}</code>
              {tool.summary && <span className="tool-summary">{tool.summary}</span>}
              {tool.error && <span className="tool-error-text">{tool.error}</span>}
            </div>
            <span className={`tool-state ${tool.status}`}>
              {tool.status === "completed"
                ? "Done"
                : tool.status === "failed"
                ? "Error"
                : "Running"}
            </span>
          </div>
        ))}
      </div>

      {expanded && (
        <pre className="tool-args-preview mono">
          {JSON.stringify(
            toolCalls.map((t) => ({ tool: t.name, arguments: t.arguments })),
            null,
            2
          )}
        </pre>
      )}
    </div>
  );
}

function ChatView({
  messages,
  sending,
  engine,
  profile,
  onSendMessage,
  onResetChat,
  onAddToCart,
  onOpenRestaurant
}) {
  const [draft, setDraft] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const submit = (text) => {
    const trimmed = String(text || "").trim();
    if (!trimmed || sending) return;
    setDraft("");
    onSendMessage(trimmed);
  };

  const hasProfileFilters =
    (profile.city && profile.city !== "All") ||
    (profile.diet && profile.diet !== "all") ||
    (profile.allergens && profile.allergens.length > 0);

  return (
    <div className="chat-workspace">
      <div className="hero-banner">
        <img
          src={heroFeast}
          alt="Curated South Indian masala dosa and saffron biryani table spread"
          referrerPolicy="no-referrer"
        />
        <div className="hero-scrim">
          <div className="hero-copy">
            <span className="hero-kicker">
              {engine === "gemini-helium"
                ? "Gemini Helium · Authenticated MCP"
                : "MCP Direct Mode · 8 Authenticated Tools"}
            </span>
            <h1>Order food naturally, verified safely.</h1>
            <p>
              Search 120 restaurants and 3,000 dishes across 6 cities with strict allergen checks, transparent pricing, and explicit order confirmation.
            </p>
          </div>
          <div className="hero-actions">
            <button
              type="button"
              className="btn-secondary-light"
              onClick={onResetChat}
              disabled={sending}
            >
              <RotateCcw size={14} />
              <span>New Chat</span>
            </button>
          </div>
        </div>
      </div>

      {hasProfileFilters && (
        <div className="active-context-bar">
          <span>Active dietary context:</span>
          {profile.city && profile.city !== "All" && <strong>{profile.city}</strong>}
          {profile.diet && profile.diet !== "all" && (
            <strong>{profile.diet === "jain" ? "Jain-friendly" : profile.diet === "veg" ? "Vegetarian" : "Non-Veg"}</strong>
          )}
          {profile.allergens?.length > 0 && (
            <strong>Excluding {profile.allergens.join(", ")}</strong>
          )}
        </div>
      )}

      <div className="prompt-strip" aria-label="Suggested prompts">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="prompt-btn"
            disabled={sending}
            onClick={() => submit(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="messages-stream" aria-live="polite">
        {messages.map((msg, idx) => (
          <div className={`chat-turn ${msg.role}`} key={idx}>
            <div className="turn-avatar" aria-hidden="true">
              {msg.role === "assistant" ? <Bot size={16} /> : <User size={16} />}
            </div>

            <div className="turn-body">
              {msg.role === "assistant" && <ToolActivity toolCalls={msg.toolCalls} />}

              <div className="turn-prose">
                <ReactMarkdown>{msg.text || (sending ? "Working..." : "")}</ReactMarkdown>
              </div>

              {msg.suggestedDishes?.length > 0 && (
                <div className="inline-suggestions">
                  {msg.suggestedDishes.slice(0, 4).map((dish) => (
                    <div className="suggest-card" key={dish.id}>
                      <div className="suggest-info">
                        <strong>{dish.name}</strong>
                        <span className="suggest-meta">
                          <span className="num">{formatRupees(dish.price)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{dish.jain_friendly ? "Jain" : dish.veg_type === "veg" ? "Veg" : dish.veg_type === "egg" ? "Egg" : "Non-Veg"}</span>
                          <span aria-hidden="true">·</span>
                          <span>Spice {dish.spice_level}/5</span>
                        </span>
                        {dish.restaurant_name && (
                          <span className="suggest-rest">{dish.restaurant_name}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn-compact-add"
                        onClick={() => onAddToCart(dish)}
                      >
                        <Plus size={13} />
                        <span>Add</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {msg.suggestedRestaurants?.length > 0 && (
                <div className="inline-suggestions">
                  {msg.suggestedRestaurants.slice(0, 4).map((rest) => (
                    <div className="suggest-card" key={rest.id}>
                      <div className="suggest-info">
                        <strong>{rest.name}</strong>
                        <span className="suggest-meta">
                          <span>{rest.cuisine}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rest.city}</span>
                          <span aria-hidden="true">·</span>
                          <span className="num">Rating {rest.rating}</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-compact-ghost"
                        onClick={() => onOpenRestaurant(rest)}
                      >
                        <span>Menu</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        className="chat-composer"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask Twiggy Genie for restaurants, safe filtered menus, cart actions, or order tracking..."
          disabled={sending}
          aria-label="Message Twiggy Genie"
        />
        <button
          type="submit"
          className="btn-primary composer-send"
          disabled={sending || !draft.trim()}
          aria-label="Send message"
        >
          <Send size={16} />
          <span>{sending ? "Sending" : "Send"}</span>
        </button>
      </form>
    </div>
  );
}

export default ChatView;
