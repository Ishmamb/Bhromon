# Trip planner ticket fares

For Train, Bus and Plane, the planner looks up each directional interdistrict leg, including the return, and multiplies the selected one-way ticket fare by the passenger count. Stops within the same district do not incur another interdistrict fare. Local transport is a separate group allowance.

## Sources and coverage

The bus and flight entries in `src/utils/transportFares.ts` are public Shohoz listings checked on 12 December 2026 for travel on 15 December 2026. Prices are one-way, in BDT, per passenger. Flight prices are the regular listed economy fares, not promotional coupons.

| Route | Bus (non-AC / AC) | Flight (economy) |
| --- | --- | --- |
| Dhaka → Sylhet | Ena 760 / Bilash 900 | Not collected |
| Sylhet → Dhaka | Ena 760 / Bilash 900 | Not collected |
| Dhaka → Cox's Bazar | Hanif 1,200 / Qatar Paribahan 1,500 | US-Bangla BS141 6,949 / Air Astra 2A441 8,049 |
| Cox's Bazar → Dhaka | Hanif 1,200 / Hanif Volvo 2,100 | Novoair VQ922 4,687 / Air Astra 2A442 5,349 |

- Bus: [Shohoz bus tickets](https://www.shohoz.com/bus-tickets)
- Flights: [Shohoz air tickets](https://www.shohoz.com/air-tickets)
- Rail: [Bangladesh Railway e-ticket](https://eticket.railway.gov.bd/). The existing train catalogue is reference/demo data, not verified railway fares. It is optional; the planner does not count it by default.

Each published listing includes its source link, observation date and travel date. These are snapshots, not a live pricing service. Confirm the actual date, class, availability and all applicable fees with the provider. No authenticated fare API is configured.

For missing routes or a different date, enter the actual quoted one-way price per person. No per-kilometre ticket fallback is used. The budget is incomplete and saving is disabled until every ticket leg has a price. Selecting an unverified train catalogue estimate is explicitly labelled. Car/mixed transport, hotel, food and other expenses remain estimates.

To refresh the snapshots, replace/add listings in `transportFares.ts` with verified route, provider, price, class, source link and dates. For live fares, integrate authorized provider APIs on the server, keeping any API credentials out of the frontend. Never scrape account-only pages or treat a missing quote as a free ticket.
