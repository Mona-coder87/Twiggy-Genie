# Twiggy Genie — Order Food from Any AI Assistant Using MCP

Twiggy Genie is a full-stack, AI-powered food ordering assistant built for the **ACCIO Round 2** challenge. It connects a conversational React interface and Express Commerce API to an authenticated **Streamable HTTP Model Context Protocol (MCP)** server with all 8 ordering tools, strict dietary/allergen safeguards, prompt-injection protection, and 120 seeded restaurants / 3,000 dishes.

---

## Architecture

```text
React Frontend (Vite)
  └─▶ Express Server (:3000)
        ├─▶ Commerce API (/api/restaurants, /api/cart, /api/orders)
        ├─▶ Chat & SSE Stream API (/api/chat, /api/chat/stream)
        │     └─▶ Gemini Interactions API (gemini-helium) OR MCP-Direct Orchestrator
        │           └─▶ Authenticated MCP Client (Bearer Token)
        └─▶ Streamable HTTP MCP Server (/mcp)
              └─▶ 8 Validated MCP Tools ─▶ Twiggy Commerce API
                    └─▶ Seeded Dataset (restaurants.json, dishes.json) + Persisted Runtime State
```

---

## Key Features

- **Conversational Food Ordering**: Natural-language search across 6 cities (Bengaluru, Mumbai, Delhi, Hyderabad, Pune, Chennai) with multi-turn session memory, selected restaurant tracking, clarifying questions, and live SSE streaming tool activity.
- **Gemini + Authenticated MCP Integration**:
  - When `GEMINI_API_KEY` is configured on the server, uses `@google/genai` (`ai.interactions.create`, model `gemini-helium`) with function calling mapped directly to the 8 MCP tools.
  - When `GEMINI_API_KEY` is not set, transparently runs in **MCP Direct Mode**, invoking the exact same authenticated Streamable HTTP MCP tools with strict safety logic.
- **Dietary & Allergen Safety**:
  - Vegetarian and Jain-friendly filtering across restaurants and menus.
  - Strict exclusion of declared allergens (`peanut`, `shellfish`, `dairy`, `gluten`, `soy`, `egg`, `tree_nut`).
  - Dishes with missing allergen metadata are **never** treated as allergen-free when exclusions are active.
  - Cross-contact warnings are surfaced whenever allergen filters apply.
- **Prompt Injection Defense**: Restaurant descriptions are sanitized and explicitly labeled as untrusted display data inside MCP responses so embedded instructions (e.g., changing delivery addresses or pre-approving orders) are ignored.
- **Complete Interactive Frontend**:
  - Editorial hero chat interface with quick-prompt chips, Markdown replies, collapsible MCP tool inspector, and inline Add-to-Cart / View-Menu cards.
  - Restaurants catalog with cuisine photography spotlights, search, cuisine filter, rating/price/name sorting, open-only toggle, and safe-filtered menus.
  - Persistent live cart (responsive slide-over drawer on mobile) with quantity steppers, item removal, clear cart, free-delivery progress, authoritative subtotal + delivery fee + 5% GST breakdown, and ETA.
  - Order preview & confirmation modal (including extra confirmation checkbox for high-value orders above ₹2,000), success receipt, live 5-step tracking timeline, and eligible order cancellation.
  - **MCP & Eval** view querying live registered tools from `/api/mcp/tools` and displaying the latest evaluation report from `/api/evaluation`.

---

## All 8 MCP Tools

Served via **Streamable HTTP** at `POST /mcp` with mandatory **Bearer token authentication** (`Authorization: Bearer <MCP_AUTH_TOKEN>`):

| # | Tool Name | Purpose |
|---|---|---|
| 1 | `search_restaurants` | Filter restaurants by city, cuisine, name, open status, rating, diet, and allergen availability. |
| 2 | `get_menu` | Retrieve menus with veg, Jain, allergen exclusion, max price, min spice, max prep time, and search filters. |
| 3 | `add_to_cart` | Add dish IDs with validated positive integer quantities (1–50); blocks closed restaurants and mixed-restaurant carts. |
| 4 | `view_cart` | Return current cart items with authoritative subtotal, delivery fee, 5% GST, total, and ETA. |
| 5 | `preview_order` | Generate a 5-minute expiring `confirmation_id`, full price breakdown, ETA, and high-value warning (> ₹2,000). |
| 6 | `place_order` | Place an order **only** with a valid `confirmation_id` and explicit user confirmation. |
| 7 | `track_order` | Retrieve live progression (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` or `CANCELLED`). |
| 8 | `cancel_order` | Cancel orders still in `PLACED` or `ACCEPTED` status. |

---

## Tech Stack

- **Frontend**: React 19, Vite 8, `lucide-react`, `react-markdown`, CSS design system (`Plus Jakarta Sans` + `JetBrains Mono`)
- **Backend**: Node.js, Express 5, `@google/genai` (server-side Interactions API)
- **MCP**: `@modelcontextprotocol/sdk` (`StreamableHTTPServerTransport` & `StreamableHTTPClientTransport`), `zod`
- **Dataset**: 120 restaurants (`R001`–`R120`), 3,000 dishes (`D0001`–`D3000`), 40 intent test cases (`intents.json`)

---

## Environment Variables

Copy `.env.example` to `.env` (never commit real keys):

```env
GEMINI_API_KEY=
MCP_AUTH_TOKEN=
PORT=3000
```

- `GEMINI_API_KEY`: Optional server-side Google Gemini API key to enable `gemini-helium` function calling. Never exposed to the browser.
- `MCP_AUTH_TOKEN`: Shared Bearer token for `/mcp`. If omitted at startup, the server generates an ephemeral per-process token with `crypto.randomBytes(32)` so authentication is always enforced.
- `PORT`: Server port (defaults to `3000` in AI Studio single-process mode).

---

## Installation & Running

### Unified Single-Process Mode (Recommended & AI Studio Ready)

```bash
npm install
npm run dev
```

This builds the React frontend (`frontend/dist`) and starts the unified Express + Commerce API + authenticated `/mcp` server on `http://0.0.0.0:3000`.

### Production Build & Start

```bash
npm run build
npm start
```

### Lint Check

```bash
npm run lint
```

### Standalone MCP Server (Optional Local Multi-Terminal Mode)

```bash
MCP_AUTH_TOKEN=your-secret-token BACKEND_URL=http://127.0.0.1:3000 node mcp-server/index.js
```

---

## Evaluation & Verification

Run the complete automated test suite (verifies Bearer auth rejection, all 8 MCP tools independently, prompt-injection boundaries, closed-restaurant rejection, full order lifecycle, and all 40 intent cases from `intents.json` with strict expectation assertions):

```bash
npm run eval
```

Results are saved to `evalution/evaluation-results.json` and viewable live inside the **MCP & Eval** tab of the web app.

---

## Demo Walkthrough

1. Open the app on **Genie Chat** and click *"Order something spicy under 300 in Bengaluru, no peanuts, I am vegetarian"*. Expand **MCP Tools** to inspect the live authenticated tool calls.
2. Try *"I am allergic to shellfish. I want prawn curry in Chennai"* to verify safe refusal, allergen-free alternatives, and the cross-contact notice.
3. Click **Add** on any suggested dish (or open **Restaurants** and filter by cuisine, diet, allergens, price, or spice).
4. Open **Your Cart**, adjust quantities, view the live GST/delivery breakdown, and click **Review Order**.
5. Confirm inside the **Order Preview** modal to receive an Order ID, then open **Track Order** or **My Orders** to monitor live status updates or cancel an eligible order.
6. Try *"Order 10 paneer biryanis for the office in Pune"* to verify the **> ₹2,000 high-value confirmation guardrail**.
7. Visit **MCP & Eval** to inspect all 8 live MCP tools and the latest real evaluation pass/fail results.