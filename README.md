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
optionally provisions demo accounts configured locally. Subsequent starts read the database and
do not re-import or erase existing records. An internet connection is needed
for the initial npm installation and online map tiles.

Optional configuration: copy `.env.example` to `.env` and set a private JWT
secret and port. The default database is `prisma/bhromon.sqlite`.

## 3. Demo accounts (local classroom demo only)

For normal use, register a traveler account from My Journey. To enable optional
pre-seeded classroom accounts, copy `.env.example` to `.env` and set your own
distinct passwords (at least eight characters) in these variables:

| Account | Email | Configure locally |
| --- | --- | --- |
| Traveler | traveler@banglavoyage.com | `BHROMON_DEMO_TRAVELER_PASSWORD` |
| Admin | admin@banglavoyage.com | `BHROMON_DEMO_ADMIN_PASSWORD` |

Restart the server after configuration. Accounts are created only when missing;
the server does not overwrite existing account passwords. The demo buttons fill
the email address; enter your chosen password manually. Never commit `.env`.
Set `JWT_SECRET` to a private random value for sessions to persist across restarts.
If it is omitted, the local server generates an ephemeral secret and sign-in
sessions expire when the server restarts. No fixed credentials are shipped.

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
    seedData.ts            Seed constants and optional local demo accounts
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


