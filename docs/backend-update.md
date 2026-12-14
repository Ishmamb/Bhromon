# Backend maintenance update

Base: BanglaVoyage main at commit 3e10ddcc4c5613cd51d6047d185a2d9ed97fa4e1.
This is an overlay update: apply the files to the existing project's root.
The React source, styles, images, seed data, Prisma schema and existing database are unchanged. No new npm dependencies or database migration are required.

## What changed

- `server.js` handles the server lifecycle, shared middleware and frontend delivery.
- `server/routes/{auth,catalogue,journey,admin,exports}.js` group the original REST endpoints by responsibility. Existing URLs and successful response shapes stay compatible.
- `server/security.js` centralizes JWT verification (HS256), access control, cookie settings, security headers and the authentication rate limiter.
- `server/validation.js` validates account/profile and trip inputs, including unpublished, duplicate and nonexistent stops. Existing saved trips are not rewritten.
- API errors for malformed JSON and invalid input are JSON responses with appropriate HTTP status codes. New users and trips use UUIDs instead of millisecond timestamps to prevent collisions.
- `docs/openapi.json` is an OpenAPI 3.0.3 description of the API, including authentication, catalogue, journey, admin and export endpoints.
- The added tests cover validation, throttling and real HTTP requests backed by a disposable SQLite database. GitHub Actions runs installation, syntax checks, unit tests, production build and the new backend integration test on pushes and pull requests.

## Run locally

1. Ensure Node.js 22.12+ is installed and run `npm ci`.
2. Use the existing local `.env` and SQLite database; do not publish either. Copy `.env.example` to `.env` only when setting up a fresh local installation.
3. Run `npm run dev` to launch the existing app.
4. Visit `http://localhost:3000/api/docs` to view the OpenAPI JSON. Import `docs/openapi.json` into an OpenAPI-compatible client (e.g. Swagger Editor or Postman) for browsing and request preparation. This update does not add Swagger UI or a new frontend page.
5. Verify using `npm run lint`, `npm test`, `npm run build` and `npm run test:backend`.

The new backend test creates temporary test-only credentials, database and uploads outside the project, verifies restart persistence and cleans up afterward. CI does not deploy the application or require production credentials.

The pre-existing `npm run test:integration` suite still fails at tests/api.test.mjs:58 because it assumes every attraction image lives in /public/images/places/. The same assertion fails against the unmodified base server. Image imports changed those paths before this update. The older suite is preserved for future maintenance; CI uses the new integration suite instead. Do not treat that legacy command as passing.

## Security and deployment notes

- Login is limited to 30 POST attempts per IP and 10 per IP+email per 10 minutes; registration is limited to 10 per IP per hour. A throttled response is HTTP 429 with `Retry-After`. These counters are process-local and reset on restart; a multi-instance deployment should use a shared limiter.
- Cookies are HTTP-only, SameSite=Lax, and Secure for direct HTTPS or when `COOKIE_SECURE=true`. Set it true on HTTPS-only production hosting; leave false for local HTTP.
- Set a strong private `JWT_SECRET` in the backend hosting service to preserve existing sessions across restarts. An ephemeral fallback is retained for local use (and warns in production); changing the configured secret invalidates existing tokens.
- Express does not trust forwarded client IP/protocol headers by default. If a controlled reverse proxy is the only ingress, configure `TRUST_PROXY_HOPS` to its actual hop count. Do not guess or blindly trust forwarded headers. Ensure all traffic passes through the intended proxy before enabling this.
- API responses are not cached. Existing bearer & cookie authentication and admin suspension checks are retained. The application's logout clears its browser cookie, not every previously issued bearer token.
- The SQLite in-memory read cache and serialized API requests retain the existing single-process architecture. No database normalization, image storage migration, hosting change or live travel-price service is included. Saved trip total remains the client's planning estimate, not a verified quote.
- Existing dependency versions are unchanged; this is not a complete security audit. No dependency upgrades or forced npm audit fixes were applied.

## Apply and submit

Clone/pull the correct shared repository and inspect its current backend before applying. If it is based on a different revision, review conflicts rather than overwriting teammates' work. Extract the overlay into the project root (where package.json and server.js are). Keep hidden files such as `.github/workflows/ci.yml` and `.env.example`.

Review `git status` and `git diff`, run the commands above, and create a branch with an honest commit message that describes the reviewed changes. Push the branch and open a pull request to the shared repo. Do not add generated SQLite files, private `.env` files, node_modules or dist. No GitHub changes were performed by this update package.
