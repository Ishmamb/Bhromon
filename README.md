# BanglaVoyage (ভ্রমণ)

BanglaVoyage is a full-stack bilingual (English / বাংলা) travel guide and trip-planning web application focused on Bangladesh. It helps travelers discover tourist destinations, district guides, local foods, and traditional products across all 8 divisions and 64 districts, optimize budget-aware itineraries, explore interactive maps, and track visited districts.

It also ships **GhurAi (ঘুরAI)** — a live, Gemini-powered travel assistant that answers in English, Bangla and Banglish, resolves follow-up questions in context, and calculates travel budgets with a deterministic server-side cost engine instead of asking a language model to do arithmetic.

---

## Features

- **Explore 64 Districts & Destinations**
  - Browse all 8 divisions and 64 districts with Bengali and English names, coordinates, main attractions, accommodation tips, transport info, and emergency details.
  - Filter destinations by division and 13 categories (`Beach`, `Hill`, `Forest`, `Waterfall`, `Lake`, `Historical`, `Religious`, `Archaeological`, `Village`, `Island`, `Wildlife`, `Adventure`, `Cultural`).
  - View detailed destination pages with estimated BDT costs, entry fees, opening hours, nearby hotels/restaurants, transport info, and safety notes.
- **Interactive Maps & 64-District Tracker**
  - Explore destinations on an interactive Leaflet / OpenStreetMap map with division and category filters.
  - Track visited districts across Bangladesh, monitor division completion progress, and export a PNG summary card of your travel map.
- **Budget-Aware Trip Planner**
  - Build multi-day itineraries from any starting district with customizable traveler count, budget (BDT), travel style (`Budget`, `Standard`, `Comfortable`), and transport mode (`Train`, `Bus`, `Car`, `Mixed`).
  - Includes nearest-neighbor route optimization (`optimizeRoute`), per-category cost estimates, printable itinerary view, and saving trips to your account.
- **Local Foods & Traditional Products**
  - Search and filter regional foods, sweets, handicrafts, traditional products, and clothing across all 64 districts, and bookmark favorites.
- **My Journey (User Accounts & Passport)**
  - Register or sign in with cookie/JWT-based authentication (`bv_token`) to save favorite destinations and foods, manage saved trips, and maintain a visited-districts passport.
- **Global Search & Excel Exports**
  - Instant search across districts, destinations, and foods (`/api/search`).
  - Export catalog data to `.xlsx` spreadsheets (destinations, districts, foods, trains, or the complete workbook).
- **Role-Protected Admin Dashboard**
  - Dedicated management interface for `ADMIN` users (see [docs/admin.md](docs/admin.md)) to manage destinations, publish/popular/hidden-gem flags, foods/products, image uploads (JPEG, PNG, WebP up to 5 MB), and user accounts/roles.
- **GhurAi Travel Assistant (AI)**
  - A Gemini-powered assistant mounted once at the application level, so it is available on every page from a responsive bottom-right edge tab.
  - Understands English, Bangla and Banglish, keeps conversational context for follow-ups, and redirects off-topic questions politely.
  - Computes transport comparisons, nearby attractions, itineraries and per-person/group budgets with a deterministic cost engine (see [GhurAi Chatbot](#ghurai-chatbot-ai-travel-assistant)).

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), Leaflet, Lucide React, Motion (`motion`)
- **Backend:** Node.js (`>=22.12.0`), Express 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `dotenv`, `xlsx`
- **AI:** Google Gemini via the official `@google/genai` SDK (server-side only; the API key is never exposed to the browser)
- **Database & ORM:** SQLite with Prisma ORM 6 (`prisma/schema.prisma`)

---

## Project Structure

```text
Bhromon/
├── docs/
│   ├── admin.md                 # Admin dashboard and demo admin recovery guide
│   └── photo-review.csv         # Photo attribution/review notes
├── prisma/
│   └── schema.prisma            # SQLite Prisma schema (Division, District, Destination, FoodProduct, Train, User, Trip, etc.)
├── public/                      # Static assets, bundled images, and photo credit pages
├── scripts/
│   ├── check-js.mjs             # JS/JSX syntax checker (via esbuild)
│   └── setup-admin.mjs          # CLI helper to provision/reset the local demo admin account
├── server/
│   ├── adminValidation.js       # Admin payload and image upload validation
│   ├── bengaliText.js           # Bengali Unicode normalisation for catalogue matching
│   ├── db.js                    # Prisma initialization, seeding, and in-memory cache sync
│   ├── ensure-sqlite.mjs        # Ensures the SQLite database file exists before Prisma push
│   ├── gemini.js                # Gemini client: system prompt, model config, error mapping
│   ├── routes/
│   │   └── assistant.js         # /api/assistant route: validation, rate limit, intent routing
│   ├── travelCost.js            # Deterministic transport/budget engine and district resolution
│   └── data/                    # Seed datasets and bundled image/food catalogs
├── src/
│   ├── components/              # Shared UI components (Navbar, LeafletMap, SafeImage)
│   ├── components/landing/
│   │   └── GhurAiAssistant.jsx  # GhurAi edge tab, chat panel and session dismissal UI
│   ├── i18n/translations.js     # English and Bengali UI strings
│   ├── pages/                   # Home, Explore, DistrictDetail, DestinationDetail, TripPlanner, Maps, Food, Profile, Admin
│   ├── utils/                   # Route/cost optimizer, navigation history helpers, and unit tests
│   ├── App.jsx                  # Root SPA component and navigation state (mounts GhurAi once)
│   └── main.jsx                 # Frontend entry point
├── tests/
│   ├── assistant.test.mjs       # GhurAi intent, cost engine, Bengali matching and rate-limit tests
│   └── api.test.mjs             # Integration tests against the Express + SQLite API
├── .env.example                 # Example environment variables
├── package.json                 # Dependencies and npm scripts
├── prisma.config.js             # Prisma configuration
├── server.js                    # Express API server + Vite middleware / static serving
└── vite.config.js               # Vite + React + Tailwind configuration
```

---

## Getting Started

### Prerequisites

- **Node.js** `>=22.12.0`
- **npm**

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment (Optional)

Copy [.env.example](.env.example) to `.env` and adjust values as needed:

```env
DATABASE_URL="file:./bhromon.sqlite"
JWT_SECRET=
PORT=3000
BHROMON_DEMO_TRAVELER_PASSWORD=
BHROMON_DEMO_ADMIN_PASSWORD=
```

- `DATABASE_URL`: SQLite file path resolved relative to `prisma/schema.prisma` (defaults to `file:./bhromon.sqlite`).
- `JWT_SECRET`: Secret used to sign session tokens (if omitted, an ephemeral secret is generated per server start).
- `PORT`: Server port (defaults to `3000`).
- `BHROMON_DEMO_TRAVELER_PASSWORD` / `BHROMON_DEMO_ADMIN_PASSWORD`: Optional passwords (8+ characters) to automatically provision local demo accounts (`traveler@banglavoyage.com` / `admin@banglavoyage.com`). Leave blank to disable automatic demo account creation.
- `GEMINI_API_KEY`: Google Gemini API key for the GhurAi assistant. Read by the server only and never sent to the browser. Get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
- `GEMINI_MODEL`: Model id for the assistant (defaults to `gemini-3.5-flash-lite`). Any compatible model from the [Gemini model list](https://ai.google.dev/gemini-api/docs/models) can be substituted.

### 3. Initialize Database & Run in Development

```bash
npm run dev
```

This runs `npm run db:setup` (creates `prisma/bhromon.sqlite` if missing, generates the Prisma Client, and pushes the schema) and starts the Express + Vite development server at `http://localhost:3000`.

### 4. Production Build & Start

```bash
npm run build
npm start
```

- `npm run build` generates the Prisma Client and builds the frontend bundle into `dist/`.
- `npm start` syncs the database schema and serves both the API and built static frontend via `node server.js --production`.

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Run `db:setup` and start the Express + Vite dev server |
| `npm run db:setup` | Ensure SQLite file exists, generate Prisma Client, and run `prisma db push` |
| `npm run build` | Generate Prisma Client and build production frontend (`dist/`) |
| `npm start` | Run `db:setup` and start Express in `--production` mode |
| `npm run lint` | Check JS/JSX/MJS syntax across source, server, scripts, and tests |
| `npm test` | Run the unit suite (`tripOptimizer`, `navigationHistory`, `foodFilters`, `plannerFilters`, `admin-content`, `place-photo-import`, `language-corrections`, `backend-validation`, `trip-planner`, `bd-geometry`, `assistant`) |
| `npm run test:integration` | Run API integration tests (`tests/api.test.mjs`) |
| `npm run db:studio` | Open Prisma Studio for database inspection |
| `npm run admin:setup` | Provision or check the local demo admin account (supports `-- --reset`) |

---

## API Endpoints Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/profile`
- **Catalog & Search:** `GET /api/divisions`, `GET /api/districts`, `GET /api/districts/:id`, `GET /api/destinations`, `GET /api/destinations/:id`, `GET /api/foods`, `GET /api/trains`, `GET /api/search`
- **User Journey:** `POST /api/user/saved-destinations/:id`, `POST /api/user/saved-foods/:id`, `POST /api/user/visited-districts/:id`, `GET /api/user/trips`, `POST /api/user/trips`, `DELETE /api/user/trips/:id`
- **Exports (`.xlsx`):** `GET /api/export/destinations.xlsx`, `GET /api/export/districts.xlsx`, `GET /api/export/foods.xlsx`, `GET /api/export/trains.xlsx`, `GET /api/export/catalog.xlsx`
- **Admin (`ADMIN` role required):** `/api/admin/overview`, `/api/admin/destinations`, `/api/admin/foods`, `/api/admin/trains`, `/api/admin/images`, `/api/admin/users`
- **AI Assistant:** `POST /api/assistant` — body `{ message, history?, lang?, people?, days?, travelStyle? }`, returns `{ reply, source, budget?, nearby?, offTopic? }`. See [GhurAi Chatbot](#ghurai-chatbot-ai-travel-assistant).

---

## GhurAi Chatbot (AI Travel Assistant)

**GhurAi (ঘুরAI)** is Bhromon's live travel assistant. It answers destination, route, transport and budget questions in **English, Bangla and Banglish**, and it is mounted once at the application level so it is available on every page from a responsive bottom-right edge tab.

### Why it is built this way

A language model is good at language and bad at arithmetic. Asking Gemini to multiply a bus fare by three people and then add hotel costs produces numbers that contradict each other between turns. So GhurAi splits the work:

- **Gemini handles language** — intent understanding, conversational phrasing, itineraries, recommendations.
- **The server handles money** — every fare, distance, nightly rate and total is computed in JavaScript from the real district catalogue and the trip planner's own rate model.

Every reply carries a `source` field so the origin of an answer is always inspectable:

| `source` | Meaning | Model called? |
|---|---|---|
| `guard` | Off-topic question, redirected politely | No |
| `calculator` | Route or budget answered by the deterministic cost engine | No |
| `catalogue` | Places/food answered directly from the district catalogue | No |
| `gemini` | Free-form travel question answered by Gemini | Yes |

### Request flow

```mermaid
flowchart TD
  User["User message (EN / বাংলা / Banglish)"] --> Fetch["POST /api/assistant"]
  Fetch --> Validate{"Valid, under 800 chars,<br/>history trimmed?"}
  Validate -->|No| Reject["400 validation error"]
  Validate -->|Yes| Limit{"Under 20 req/hr per IP?"}
  Limit -->|No| TooMany["429 RATE_LIMITED"]
  Limit -->|Yes| Intent["detectTravelIntent"]
  Intent -->|Off-topic| Guard["guard: polite redirect<br/>(no model call)"]
  Intent -->|Route or budget| Calc["estimateTripBudget<br/>travelCost.js"]
  Calc --> Resolve["resolveDistrict<br/>English / বাংলা / Banglish"]
  Resolve -->|"No match"| Gemini["Gemini fallback"]
  Resolve -->|Match| Reply["calculator: budget + comparisons"]
  Intent -->|Places| Catalog["catalogue: destinations + local food<br/>+ nearbyDistricts"]
  Intent -->|Travel, open-ended| Gemini
  Gemini --> Reply2["gemini: reply text"]
```

### The cost engine (`server/travelCost.js`)

The engine reuses `calculateDistanceKm` from the trip planner, so the assistant and the planner agree on distances.

**Transport rates** — per kilometre, with a route factor and an average speed:

| Mode | ৳/km | Route factor | Avg. speed |
|---|---|---|---|
| Bus | 4.0 | 1.30 | 38 km/h |
| Train | 3.5 | 1.25 | 50 km/h |
| Car (private) | 18.0 | 1.30 | 45 km/h |

**Daily allowances** — per person per day, per travel style:

| Style | Food | Local transport | Hotel per room |
|---|---|---|---|
| Budget | ৳500 | ৳150 | ৳1,400 |
| Standard | ৳750 | ৳250 | ৳2,200 |
| Comfortable | ৳1,200 | ৳400 | ৳3,500 |

**How a total is assembled**

- Transport = primary mode fare × legs (1 for one-way, 2 for return) × travellers. Car fares cover the whole vehicle, so the group cost is `fare × vehicles` with 4 seats per vehicle.
- Rooms = `ceil(travellers / 2)`; nights = `days − 1`; accommodation = `rooms × roomRate × nights`.
- Local transport and food scale with `travellers × days`.
- Contingency = 10% of the subtotal, rounded up.
- A seasonal road factor of **1.1** applies for November–February.
- `perPersonBdt` is derived from the group total, so the two can never disagree.

**One-way vs. return** are always reported separately. A one-way trip reports no return cost.

### Deterministic district resolution

`resolveDistrict` matches a user's place name against the real catalogue in escalating tiers of forgiveness:

1. Exact district id.
2. Exact English name or Bengali name.
3. Bengali name compared on its **nukta-stripped, canonicalised** form.
4. Alphanumeric-squashed match, so `Cox's Bazar` matches `cox sbazar`.
5. District-id suffix match.
6. Substring match in either direction.

Bengali needs special handling because several visually identical letters are *not* canonically equivalent under NFC or NFKC. `server/bengaliText.js` maps every such letter onto one codepoint and drops the nukta, so a district matches whether the catalogue or the user typed the composed (`ড়`) or decomposed (`ঢ` + `ড়`) form.

### Bengali, Banglish and English

Intent detection uses literal hint lists rather than fuzzy matching, so a hint cannot accidentally match an unrelated word. The lists carry the spellings that are actually typed — Bengali writes the same word with different vowel signs and joiners (`কবি`, `কবে`, `কবো`), and Banglish mixes Latin script with phonetic spelling (`kivabe jabo`, `khoroch kom kontay`).

Route detection runs in two stages:

1. **Pattern match** for explicit phrasing — `Dhaka to Netrokona`, `dhaka theke netrokona`, `ঢাকা থেকে নেত্রকোণা`.
2. **Catalogue scan** — finds any two real district names mentioned in the message, in the order they appear. This catches questions with no trailing verb, such as `Dhaka theke Netrokona 2 diner tour budget koto?`.

### Contextual follow-ups

A follow-up that names no place is answered from the conversation already in context. After `Dhaka to Netrokona budget koto?`, the question `Khoroch kom kontay?` resolves to the same route and returns a fresh comparison.

History handling (`trimHistory`) keeps the **12 most recent turns** within a **6,000-character budget**, walks backwards so the newest turns survive, caps each turn at 2,000 characters, and discards malformed entries rather than forwarding them upstream.

### Off-topic handling

Off-topic questions are caught **before** any model call and answered with a fixed polite redirect:

> I'm Bhromon's travel assistant. I can help you with destinations, routes, transportation and travel budgets in Bangladesh.

> আমি ভ্রমণের সহকারী। আমি বাংলাদেশের গন্তব্য, রুট, যাতায়াত ও ভ্রমণ বাজেট নিয়ে সাহায্য করতে পারি।

The off-topic list covers English and Bengali topics including literature, poetry, politics, sports, stock prices, medical questions, programming homework and weather outside Bangladesh. A message only counts as off-topic when it contains no travel signal at all, so a genuine travel question that happens to mention one of these words still reaches the assistant.

### Safety, limits and error handling

| Concern | Handling |
|---|---|
| API key exposure | Read from `process.env` on the server only; never present in `src/**` or sent to the browser |
| Malformed body | Rejected with a 400 and a plain message |
| Empty message | Rejected with a 400 |
| Oversized message | Rejected above 800 characters |
| Long context | History trimmed to 12 turns / 6,000 characters |
| Rate limiting | Fixed-window, 20 requests per hour per IP, process-local, with `Retry-After` |
| Upstream timeout | 20-second abort signal, mapped to a 504 |
| Upstream 429 | Mapped to a 503 with a busy message |
| Upstream 4xx | Mapped to a 502 rejected message |
| Blocked or empty response | Mapped to a 400 / 502 without leaking upstream detail |
| Not configured | Mapped to a 503 |

### User interface

The assistant lives in `src/components/landing/GhurAiAssistant.jsx` and is mounted once in `src/App.jsx` (it was removed from `HomePage.jsx` to avoid a double mount).

- **Edge tab** — a round-edged bottom-right tab with the mascot, the name, and a close cross.
- **Session dismissal** — closing the tab hides it for the rest of the browser session via `sessionStorage`; a small restore button replaces the tab and brings it back.
- **Suggestions** — four ready-made prompts, in English or Bengali depending on the active language.
- **Composer** — a multiline input with a character limit, plus a clear control that starts a new conversation.
- **Rich replies** — Markdown-lite rendering for bold headings, tables and lists.
- **Status** — a loading indicator while a reply is pending, and a distinct error state when the server rejects or times out.
- **Badge** — replies from the calculator are labelled **Calculated estimate** so users can tell a computed budget from a model answer.
- **Disclaimer** — every reply carries a note that fares and schedules change and should be confirmed before travelling.
- **Responsive** — the panel stays within the viewport at 390 px wide, with a mobile layout and a fitting placeholder.

All interface strings are translated in `src/i18n/translations.js` for both English and Bengali.

### Files

| File | Role |
|---|---|
| `server/gemini.js` | Gemini client, system prompt, model resolution, error mapping |
| `server/travelCost.js` | Cost engine, district resolution, nearby districts |
| `server/bengaliText.js` | Bengali Unicode normalisation |
| `server/routes/assistant.js` | Route registration, validation, rate limit, intent routing, reply formatting |
| `src/components/landing/GhurAiAssistant.jsx` | Edge tab, chat panel, session dismissal |
| `src/i18n/translations.js` | English and Bengali assistant strings |
| `tests/assistant.test.mjs` | Unit tests for intent, cost engine, Bengali matching, rate limiting |

### Example

**Query:** `Dhaka theke Netrokona 2 diner tour budget koto?` (3 people)

**Reply:** a calculated estimate with a per-expense table, **৳15,321** total for the group, **৳5,107** per person, and **৳1,764** for each of the one-way and return legs.

---

## Recent Updates

### GhurAi chatbot (2025)

The largest recent change is the arrival of **GhurAi**, the live AI travel assistant. Full details are in [GhurAi Chatbot](#ghurai-chatbot-ai-travel-assistant).

**Added**

- `server/gemini.js` — Gemini client built on the official `@google/genai` SDK, with a travel-specialist system prompt, a configurable model (`GEMINI_MODEL`, default `gemini-3.5-flash-lite`), and every upstream failure mapped to a stable error shape.
- `server/travelCost.js` — deterministic transport and budget engine, multi-tier district resolution, and nearby-district calculation.
- `server/bengaliText.js` — Bengali Unicode normalisation so district names match regardless of composed or decomposed form.
- `server/routes/assistant.js` — the `/api/assistant` endpoint with request validation, a fixed-window per-IP rate limit, intent routing, history trimming and reply formatting.
- `tests/assistant.test.mjs` — unit coverage for intent detection, the cost engine, Bengali matching, history trimming and the rate limiter.
- English and Bengali interface strings for the assistant in `src/i18n/translations.js`.

**Changed**

- `server.js` — mounts `registerAssistantRoutes`.
- `src/App.jsx` — mounts `GhurAiAssistant` once at the application level.
- `src/pages/HomePage.jsx` — removed the previous duplicate assistant mount.
- `src/components/landing/GhurAiAssistant.jsx` — rebuilt as a responsive bottom-right edge tab with a session-scoped dismissal, suggestions, a multiline composer, Markdown-lite rendering, loading and error states, and a calculated-estimate badge.
- `package.json` — added `@google/genai`.
- `.env.example` — documented `GEMINI_API_KEY` and `GEMINI_MODEL`.

### Earlier work

- Interactive district maps built with Leaflet and real admin-1 boundaries.
- The GhurAi brand assets (`public/brand/ghurai-mascot.svg`, `public/brand/ghurai-lockup.svg`).

### Verification

| Check | Result |
|---|---|
| Unit suite (`npm test`) | 76 passed, 0 failed |
| Lint (`npm run lint`) | Syntax checked across 81 files |
| Production build (`npm run build`) | Exit code 0 |
| Live Gemini probe | Model `gemini-3.5-flash-lite` returned the expected response |
| Literal intent matrix | 14 / 14 passed |
| Consolidated live API verification | 22 / 22 passed |
| Secret scan | No leaked Gemini key; no Gemini references under `src/**` |

---

## Admin Setup

For full details on administrator capabilities, image uploads, and resetting the demo admin account, see [docs/admin.md](docs/admin.md).
