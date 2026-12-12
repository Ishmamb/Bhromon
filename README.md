# BanglaVoyage (ভ্রমণ)

BanglaVoyage is a full-stack bilingual (English / বাংলা) travel guide and trip-planning web application focused on Bangladesh. It helps travelers discover tourist destinations, district guides, local foods, and traditional products across all 8 divisions and 64 districts, optimize budget-aware itineraries, explore interactive maps, and track visited districts.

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

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), Leaflet, Lucide React, Motion (`motion`)
- **Backend:** Node.js (`>=22.12.0`), Express 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `dotenv`, `xlsx`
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
│   ├── db.js                    # Prisma initialization, seeding, and in-memory cache sync
│   ├── ensure-sqlite.mjs        # Ensures the SQLite database file exists before Prisma push
│   └── data/                    # Seed datasets and bundled image/food catalogs
├── src/
│   ├── components/              # Shared UI components (Navbar, LeafletMap, SafeImage)
│   ├── i18n/translations.js     # English and Bengali UI strings
│   ├── pages/                   # Home, Explore, DistrictDetail, DestinationDetail, TripPlanner, Maps, Food, Profile, Admin
│   ├── utils/                   # Route/cost optimizer, navigation history helpers, and unit tests
│   ├── App.jsx                  # Root SPA component and navigation state
│   └── main.jsx                 # Frontend entry point
├── tests/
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
| `npm test` | Run unit tests (`tripOptimizer.test.js`, `navigationHistory.test.js`) |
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

---

## Admin Setup

For full details on administrator capabilities, image uploads, and resetting the demo admin account, see [docs/admin.md](docs/admin.md).
