# BanglaVoyage — Bhromon (ভ্রমণ)
**First project update / local demonstration**

Discover Bangladesh. Plan your journey. This is the React + TypeScript version
of the supplied BanglaVoyage project, with an Express REST API and a real SQLite
database managed by Prisma. It retains the included travel catalogue and React
pages, and no longer uses PHP or a JSON file as its runtime database.

## 1. Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 + TypeScript (Vite) |
| Styling | Tailwind CSS 4 |
| Backend | Node.js + Express REST API (TypeScript) |
| Database | SQLite |
| ORM | Prisma 6 |
| Authentication | JWT + bcrypt (bcryptjs implementation) |
| Maps | Leaflet + OpenStreetMap |
| Live weather | Open-Meteo planned for final update (not implemented here) |

The only planned-stack substitution is **SQLite instead of MySQL**. SQLite is a
local database file, so you do not need XAMPP, MySQL Server, PHP, or an API key.

## 2. Run on Windows (VS Code / CMD / PowerShell)

1. Install Node.js 22.12 or later (Node.js 22 LTS recommended).
2. Extract the ZIP to a folder. Open that folder in VS Code or open CMD in it.
3. Run:

   ```bash
   npm ci
   npm run dev
   ```

4. Open **http://localhost:3000** in your browser.

The start command generates the Prisma client and creates the SQLite schema.
On the first run, the Express server imports the bundled initial catalogue and
two demo accounts into the database. Subsequent starts read the database and
do not re-import or erase existing records. An internet connection is needed
for the initial npm installation and online map tiles.

Optional configuration: copy `.env.example` to `.env` and change the JWT
secret and port. The default database is `prisma/bhromon.sqlite`.

## 3. Demo accounts (local classroom demo only)

| Account | Email | Password |
| --- | --- | --- |
| Traveler | traveler@banglavoyage.com | Voyage2026! |
| Admin | admin@banglavoyage.com | Admin2026! |

These are the pre-existing intended demo accounts, not production credentials.
The new registration form also creates accounts with bcrypt-hashed passwords.
Do not deploy the demo publicly with these known passwords or the fallback
JWT secret.

## 4. Suggested first-update demonstration

- Explore 64 districts in eight divisions and 243 destination records.
- View destination details and local food products; try global search.
- Build a trip using the itinerary and estimated-cost calculator.
- Search the included train timetable (sample data, not live railway booking).
- Sign in, save a destination or trip, and view the personal journey/passport.
- Show the database in Prisma Studio:

   ```bash
   npm run db:studio
   ```

- Stop and restart the website, then sign in to show that saved data persists.

The original project also includes quiz, articles, map and admin screens. These
are retained from its React implementation. Live weather, safety alerts and
real hotel/transport bookings are not claimed as completed features.

## 5. Source structure

```text
src/
  main.tsx                 React entry point
  App.tsx                  App state and navigation
  pages/                   Feature pages
  components/              Navbar, images, Leaflet map
  i18n/                    English/Bengali strings
  utils/                   Trip optimization and tests
server.ts                  Express REST API and Vite/static hosting
server/
  db.ts                    Prisma data access and SQLite transactions
  data/
    initial.json           One-time seed fixture (not runtime storage)
    seedData.ts            Seed constants and hashed demo accounts
prisma/
  schema.prisma            SQLite schema, models and foreign keys
  bhromon.sqlite           Generated on first run; excluded from source ZIP
prisma.config.ts           Prisma setup, default connection
public/                    Supplied travel images and catalogue assets
tests/api.test.mjs          Isolated API/database integration test
```

### How the database works

React fetches REST endpoints under `/api`. Express loads the records from
SQLite via Prisma at startup, retains an in-process read cache for the existing
filtering logic, and commits changed records through Prisma transactions before
responding to a successful write. The database contains separate tables for
users, divisions, districts, destinations, foods, trains, articles, quiz
questions, quiz attempts and trips. Array-valued attributes such as saved
destination IDs use SQLite JSON fields. This implementation is designed for
one local server process, not concurrent multi-server deployment.

### Checks

```bash
npm run db:setup
npm run lint
npm test
npm run build
npm run test:integration
```

The integration test creates a separate temporary SQLite database and checks
the API, login, registration, bookmarking, trip persistence after a restart,
and admin destination CRUD. For a production-style local preview run
`npm run build` followed by `npm start`.

## 6. A note on this conversion

The supplied ZIP contained both a vanilla HTML/CSS/JS frontend and a separate
React/Tailwind frontend, together with an Express server and PHP files.
This revised package activates the already included React UI to match the
presentation. Its layout may differ from the vanilla website preview.
The unused PHP/vanilla entry points were removed to avoid confusion, and
the original JSON catalogue is now an initialization fixture only.

## 7. Place-photo update

All 64 district and 243 destination entries now point to local image assets.
The photo credits page (linked from the footer and place detail screens)
includes the source file, photographer/author, license and a place-specific
Wikimedia Commons search link. See `public/photo-credits.csv` for an inventory.

When a reliable exact attraction photograph was unavailable, an explicitly
labeled representative district/region image is used instead. Such images
are not represented as photographs of the attraction itself. Newly obtained
images are included in the ZIP, resized and converted to WebP for efficient
loading; no API key or online image fetching is needed to display them.

### Upgrade your existing first-update project without losing data

1. Stop the old running server with Ctrl+C.
2. Extract this new ZIP into a separate folder.
3. To retain your old accounts, trips, and saved places, first make a backup,
   then copy `prisma/bhromon.sqlite` from the old project into the new
   project's `prisma` folder. Do this before starting the new server.
4. In the new folder run `npm install` and `npm run dev`.

The server updates only the old stock image URLs for the original catalogue.
It does not reset accounts, trips, bookmarks or custom image assignments.

## 8. All-district food, fruit and product catalogue

The attached 64-district CSV is included as `server/data/food-catalog.csv`.
The 206 records are loaded from the bundled JSON into the Prisma SQLite
FoodProduct table. The Foods & Products page now supports all-district and
individual district filters, type filters, English/Bengali name or district
search, photo credits, and incremental loading. The district detail pages
and saved item lists use the same catalogue.

Each item has a locally bundled image. Photos of general items are labeled
"Representative item photo"; related images are labeled "Related photo ·
exact item unavailable". Where named specialty images could be identified
they are shown directly. See `public/food-photo-credits.html` and
`public/food-photo-credits.csv` for artwork attribution and license details.
Regional examples are not necessarily unique to their district or GI products.

You can upgrade using the SQLite-copy steps above. The first startup adds
nullable recognition and catalogue ID fields, then updates the original
30 food records in place and adds the other 176. All original food IDs,
custom image URLs and existing account, trip and bookmark records are
retained. The migration runs only once per database. No new dependencies or
external image API keys are required.

## 9. Bangladesh-only My Journey dashboard

The profile now features a personal welcome, nationwide district progress
(64 districts), completed divisions, saved places, saved food/products and saved
trip counters. Division progress bars lead to a searchable district tracker,
and milestones unlock at 1, 8, 32 and 64 visited districts. District check-ins
persist in SQLite. Travel passport stamps are historical souvenirs and do not
disappear when a district is unmarked. New accounts begin with no visits.

The Maps screen and downloadable travel summary are Bangladesh-only. The
country tracker and its API routes have been removed. The unused legacy
`visitedCountryCodes` SQLite field remains privately in the database so
existing accounts can be upgraded without dropping a column or losing data.
It is no longer sent to the client and cannot be edited via the API.

Upgrade using the database-copy instructions in section 7. No new package
dependencies or database reset are required.
