# Trip planner update

Base commit: ef5126c (Improved backend architecture and security).
Apply as an overlay to the shared BanglaVoyage repository after pulling that update. No new npm dependencies, no Prisma schema changes and no database migration are required. Existing trips, photos and accounts are left intact.

## What changed

- `POST /api/trips/estimate` accepts destination IDs, starting district, days, travelers, budget, style, transport, optional travelDate and optional optimize. It returns the server-generated round trip, day allocations, travel and cost estimates, leg-level fare sources, assumptions and warnings.
- `POST /api/user/trips` still saves the existing trip fields. It recalculates the total and ordered stops from authoritative catalogue records before writing to SQLite. Client totals, custom coordinates, entry fees and fare inputs are ignored.
- Nearest neighbour provides a starting tour. Closed-loop **2-opt** improves it using the distance model (up to 12 improving passes); the departure-date objective includes the return to the starting district. Manual order remains available. This is a heuristic, not a proof of a globally shortest route.
- Dynamic programming allocates contiguous stops across the trip days, minimizing overloaded days and balancing estimated active hours. The final day includes the return leg. Overnight transit legs are not split automatically across days.
- Warnings flag days above 10 active hours, more than 8 travel hours, over-budget plans, unsupported rail corridors, unconfirmed reverse train references, and monsoon weather uncertainty. Two hours per attraction are assumed; opening hours, traffic, individual accessibility, exact schedules and weather are not live-checked. Saving a warned itinerary is permitted for planning purposes.
- Distances use Haversine geography, 1.15 within-district road allowance, 1.3 road corridor allowance, or 1.25 rail corridor allowance with station-transfer approximations using district headquarters. This is not exact road/rail navigation. Catalogue coordinates must be accurate for meaningful estimates.
- Bus/car costs are estimated per mode; train or mixed modes use matching rail catalogue references where available and otherwise estimate bus travel. A reverse reference does not establish a return schedule. Same-district public travel uses local transport allowance rather than an intercity fare. Local transport is estimated as the greater of the daily style allowance and the modeled local distance at BDT 5/km per person, with seasonal adjustment; cars use vehicle capacity of four.
- Seasonal planning assumptions are applied to each calendar day in Bangladesh time. November–February: hotel +20%, meals +5%, local transport and road rates +10%. June–September: local transport and road rates +10% (disruption allowance). Other months use baseline rates. These factors are assumptions, not surveyed seasonal prices. The existing 10% contingency, low/high planning ranges, hotel/meal/entry fee breakdown and budget comparison are preserved.
- The existing planner layout has minimal functional changes: travel start date, calculated-by-server label, progress/retry state, season/source information and itinerary warnings. Saving is disabled until the current preview has returned. The existing frontend, other pages and data content are otherwise unchanged.

## Verified transport fare policy

The existing railway catalogue is **not independently verified** and has no seat-class provenance. It is used as a reference only (the highest valid stored fare on that corridor as a planning allowance, without asserting a particular class or a confirmed service). Actual prices may vary. No current official fare table could be retrieved from the railway site during this update, so `server/data/verified-fares.json` has an empty `fares` array. No fabricated official fare is included.

When a teammate can check a dated publication or official ticket quote at https://railway.gov.bd/ or https://eticket.railway.gov.bd/, they can add a directional record to the array using these fields:

- `fromDistrictId` and `toDistrictId`: exact different district IDs.
- `fareClass`: Shovon Chair (the planner's reference class; other classes are not silently substituted).
- `fareBdt`: positive integer, per traveler, in BDT.
- `sourceUrl`: actual official railway HTTPS publication/quote source, not a generic placeholder. A source URL alone does not verify a price.
- `verifiedOn`: actual date a curator checked the specific route and class (YYYY-MM-DD).
- `validFrom`, `validThrough`: documented validity dates. If the end date is unavailable, use the day of the quote rather than inventing future validity.

Only records with acceptable source domain, class, valid dates and reasonable integer fare, checked within 180 days, are eligible. The date of the particular travel leg must be within the validity interval. Each direction requires its own record; no automatic verified return fare is inferred. The API returns source and check date for any used record. No external live fare API, paid mapping service or API key is required. This model does not book tickets or guarantee availability.

## Database compatibility

No schema migration. The trip table saves the recomputed estimate, stop order, existing inputs and creation time. The selected travel date, detailed cost breakdown and warning list are returned for the preview/save response only and are not persisted. Thus previously saved trips still display normally; a future optional additive schema migration would be needed to preserve the selected date and detailed itinerary.

## Verify and submit

1. Pull the latest shared main branch and create a review branch (make sure the previous backend update is present).
2. Extract the ZIP contents directly into the project root and replace matching files.
3. If dependencies are already installed, no reinstall is needed. Run:
   - `npm test`
   - `npm run test:backend`
   - `npm run lint`
   - `npm run build`
4. Start `npm run dev`, open the planner, select dates in March and December for the same trip; check the totals, route, warnings, manual ordering and signed-in trip save. The backend also exposes the updated OpenAPI JSON at /api/docs.
5. Review git status/diff, then commit the actual reviewed changes and push the branch. Existing CI will run the checks after push; this update makes no GitHub changes.

The previous legacy integration test still has an old image-path assertion that fails on the baseline; CI uses test:backend instead.
