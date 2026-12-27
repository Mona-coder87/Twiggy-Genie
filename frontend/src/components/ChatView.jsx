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
  Sparkles,
  Flame,
  Leaf,
  Clock,
  ShieldAlert,
  Package
} from "lucide-react";
import { HERO_IMAGE, getCuisineImage, getDishThumbnail } from "../utils/cuisineImages";
import { formatRupees } from "../utils/api";

const SUGGESTED_PROMPTS = [
  {
    text: "Find spicy vegetarian food under ₹300.",
    icon: Flame
  },
  {
    text: "Find Jain-friendly restaurants in Bengaluru.",
    icon: Leaf
  },
  {
    text: "Show restaurants that deliver within 30 minutes.",
    icon: Clock
  },
  {
    text: "Find peanut-free food options.",
    icon: ShieldAlert
  },
  {
    text: "Track my latest order.",
    icon: Package
  }
];

function ToolTimeline({ toolCalls }) {
  const [expanded, setExpanded] = useState(false);

  if (!toolCalls || toolCalls.length === 0) return null;

  return (
    <div className="tool-timeline">
      <button
        type="button"
        className="tool-timeline-toggle"
        onClick={() => setExpanded((prev) => !prev)}
      >
        <span className="tool-timeline-heading">
          <Wrench size={13} />
          <span>MCP Activity Timeline ({toolCalls.length} {toolCalls.length === 1 ? "step" : "steps"})</span>
        </span>
        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      <div className="tool-timeline-steps">
        {toolCalls.map((tool, idx) => {
          const stateClass =
            tool.status === "completed"
              ? "completed"
              : tool.status === "failed"
              ? "failed"
              : "running";

          return (
            <div className={`tool-step-row is-${stateClass}`} key={`${tool.name}-${idx}`}>
              <div className="tool-step-main">
                <code className="mono tool-step-name">{tool.name}</code>
                {tool.summary && <span className="tool-step-summary">{tool.summary}</span>}
                {tool.error && <span className="tool-step-error">{tool.error}</span>}
              </div>
              <span className={`tool-state-label ${stateClass}`}>
                {tool.status === "completed"
                  ? "Done"
                  : tool.status === "failed"
                  ? "Error"
                  : "Running"}
              </span>
            </div>
          );
        })}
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
  userInitials = "DU",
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

  const isFreshConversation = messages.length <= 1;
  const hasProfileFilters =
    (profile.city && profile.city !== "All") ||
    (profile.diet && profile.diet !== "all") ||
    (profile.allergens && profile.allergens.length > 0);

  return (
    <div className="chat-workspace">
      <div className="chat-header-strip">
        <div className="chat-title-group">
          <span className="chat-genie-badge" aria-hidden="true">
            <Sparkles size={17} />
          </span>
          <div>
            <h1>Genie Chat</h1>
            <p>
              {engine === "gemini-helium"
                ? "Powered by Gemini & 8 authenticated MCP tools"
                : "Running in MCP Direct Mode · 8 authenticated tools"}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={onResetChat}
          disabled={sending}
        >
          <RotateCcw size={14} />
          <span>New Chat</span>
        </button>
      </div>

      {/* Editorial Welcome Hero shown on fresh conversation */}
      {isFreshConversation && (
        <section className="chat-hero">
          <img
            src={HERO_IMAGE}
            alt="Curated Indian feast table featuring masala dosa, saffron biryani, and artisanal dishes"
            referrerPolicy="no-referrer"
          />
          <div className="chat-hero-overlay">
            <div className="chat-hero-copy">
              <span className="hero-eyebrow">
                <Sparkles size={13} />
                <span>AI Food Ordering · Verified Safely via MCP</span>
              </span>
              <h2>What are you craving today?</h2>
              <p>
                Ask naturally to discover 120 restaurants and 3,000 dishes across 6 cities.
                Every diet rule, allergen exclusion, and order confirmation is verified directly by the backend.
              </p>
            </div>
          </div>
        </section>
      )}

      {hasProfileFilters && (
        <div className="active-context-bar">
          <span>Active dietary context:</span>
          {profile.city && profile.city !== "All" && (
            <span className="context-chip">{profile.city}</span>
          )}
          {profile.diet && profile.diet !== "all" && (
            <span className="context-chip">
              {profile.diet === "jain" ? "Jain-friendly" : "Vegetarian"}
            </span>
          )}
          {profile.allergens?.length > 0 && (
            <span className="context-chip">
              No {profile.allergens.map((a) => a.replace("_", " ")).join(", ")}
            </span>
          )}
        </div>
      )}

      {/* Prompt Cards when fresh, compact strip once chatting */}
      {isFreshConversation ? (
        <div className="prompt-grid" aria-label="Suggested prompts">
          {SUGGESTED_PROMPTS.map(({ text, icon: Icon }) => (
            <button
              key={text}
              type="button"
              className="prompt-card"
              disabled={sending}
              onClick={() => submit(text)}
            >
              <span className="prompt-card-icon" aria-hidden="true">
                <Icon size={15} />
              </span>
              <span className="prompt-card-text">{text}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="prompt-compact-strip" aria-label="Suggested follow-up prompts">
          {SUGGESTED_PROMPTS.map(({ text }) => (
            <button
              key={text}
              type="button"
              className="prompt-compact-btn"
              disabled={sending}
              onClick={() => submit(text)}
            >
              {text}
            </button>
          ))}
        </div>
      )}

      <div className="messages-stream" aria-live="polite">
        {messages.map((msg, idx) => {
          const isAssistant = msg.role === "assistant";
          const isStreamingEmpty = isAssistant && sending && !msg.text && idx === messages.length - 1;

          return (
            <div className={`chat-turn ${msg.role}`} key={idx}>
              <div className="turn-avatar" aria-hidden="true">
                {isAssistant ? <Sparkles size={15} /> : userInitials}
              </div>

              <div className="turn-body">
                {isAssistant && <ToolTimeline toolCalls={msg.toolCalls} />}

                <div className="turn-bubble">
                  {isStreamingEmpty ? (
                    <div className="typing-indicator" aria-label="Twiggy Genie is thinking">
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                      <span className="typing-label">Checking menus via MCP...</span>
                    </div>
                  ) : (
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  )}
                </div>

                {msg.suggestedDishes?.length > 0 && (
                  <div className="inline-suggestions">
                    {msg.suggestedDishes.slice(0, 4).map((dish) => (
                      <div className="suggest-card" key={dish.id}>
                        <img
                          className="suggest-thumb"
                          src={getDishThumbnail(dish.name, dish.cuisine)}
                          alt={dish.name}
                          referrerPolicy="no-referrer"
                        />
                        <div className="suggest-info">
                          <strong>{dish.name}</strong>
                          <span className="suggest-meta">
                            <span className="num">{formatRupees(dish.price)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {dish.jain_friendly
                                ? "Jain"
                                : dish.veg_type === "veg"
                                ? "Veg"
                                : dish.veg_type === "egg"
                                ? "Egg"
                                : "Non-Veg"}
                            </span>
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
                        <img
                          className="suggest-thumb"
                          src={getCuisineImage(rest.cuisine)}
                          alt={rest.cuisine}
                          referrerPolicy="no-referrer"
                        />
                        <div className="suggest-info">
                          <strong>{rest.name}</strong>
                          <span className="suggest-meta">
                            <span>{rest.cuisine}</span>
                            <span aria-hidden="true">·</span>
                            <span>{rest.city}</span>
                            <span aria-hidden="true">·</span>
                            <span className="num">{rest.rating}</span>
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
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="chat-composer-wrap">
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
            placeholder="Ask Twiggy Genie for restaurants, allergen-safe dishes, cart totals, or tracking..."
            disabled={sending}
            aria-label="Message Twiggy Genie"
          />
          <button
            type="submit"
            className="btn-primary composer-send"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
          >
            <Send size={15} />
            <span>{sending ? "Sending" : "Send"}</span>
          </button>
        </form>
        <p className="composer-footnote">
          Orders are never placed without your explicit preview confirmation.
        </p>
      </div>
    </div>
  );
}

export default ChatView;
