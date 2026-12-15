// Structured travel-cost estimation for the GhurAi assistant.
//
// The arithmetic is done here, not by the model, so per-person and group
// totals stay internally consistent. Distances, speeds and fares are the
// same planning assumptions the trip planner already uses — they are
// estimates, not live timetables or confirmed quotations.

import { calculateDistanceKm, bangladeshDate } from '../src/utils/tripOptimizer.js';
import { normalizeBengali } from './bengaliText.js';

const round = n => Math.round(n);
const normal = value => String(value || '').trim().toLowerCase();
// Bengali has visually identical letters that are NOT canonically
// equivalent, so neither NFC nor NFKC makes them equal:
//   "ঢ" (U+09A2, used by the catalogue) vs "ড়" (U+09DC, commonly typed)
//   "ড়" (U+09A1 + U+09BC) vs "ঢ" + "ড়"
// Mapping every such letter onto one canonical codepoint, and dropping the
// nukta, makes a district match regardless of which form was typed.
const nfkc = normalizeBengali;

// Per-kilometre planning rates. Mirrors the trip planner's transport model.
const RATES = {
    bus: { perKm: 4, factor: 1.3, speed: 38 },
    train: { perKm: 3.5, factor: 1.25, speed: 50 },
    car: { perKm: 18, factor: 1.3, speed: 45 },
};
const VEHICLE_SEATS = 4;

// Food, local transport and lodging allowances per person per day.
const DAILY = {
    Budget: { food: 500, local: 150, hotelPerRoom: 1400 },
    Standard: { food: 750, local: 250, hotelPerRoom: 2200 },
    Comfortable: { food: 1200, local: 400, hotelPerRoom: 3500 },
};

export const STYLES = Object.keys(DAILY);

function validCoords(point) {
    return Number.isFinite(point?.lat) && Number.isFinite(point?.lng) &&
        Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
}

/**
 * Resolve a user-supplied place name against the real catalogue.
 * Matching is deliberately forgiving so Banglish spellings still resolve.
 */
export function resolveDistrict(query, districts) {
    if (!query || !Array.isArray(districts)) return null;
    const raw = nfkc(String(query).trim());
    if (!raw) return null;
    const lower = nfkc(raw.toLowerCase());
    const squash = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const squashed = squash(raw);
    let match = districts.find(d => d.id.toLowerCase() === lower || d.id.toLowerCase() === `dist-${lower}`);
    if (!match)
        match = districts.find(d => d.name.toLowerCase() === lower || nfkc(d.nameBn || '') === lower);
    // Bengali names are compared on their nukta-stripped form, because
    // "ঢ" + "ড়" and "ড়" are visually identical but not canonically equal.
    if (!match && raw !== lower)
        match = districts.find(d => nfkc(d.nameBn || '') === lower);
    if (!match && squashed)
        match = districts.find(d => squash(d.name) === squashed || squash(nfkc(d.nameBn || '')) === squashed);
    if (!match && squashed)
        match = districts.find(d => squash(d.id.replace(/^dist-/, '')) === squashed);
    // Last resort: a district whose name contains the query (or vice versa).
    if (!match && squashed.length >= 3)
        match = districts.find(d => squash(d.name).includes(squashed) || (d.nameBn && nfkc(d.nameBn).includes(lower)));
    return match && validCoords(match) ? match : null;
}

/**
 * Estimate the one-way cost of a single transport mode between two districts.
 */
export function estimateLeg(from, to, mode, { seasonalRoadFactor = 1 } = {}) {
    const directKm = calculateDistanceKm(from.lat, from.lng, to.lat, to.lng);
    const rate = RATES[mode] || RATES.bus;
    const distanceKm = Math.round(directKm * rate.factor * 10) / 10;
    const travelTimeHours = Math.round((distanceKm / rate.speed) * 10) / 10;
    const perPersonBdt = round(distanceKm * rate.perKm * seasonalRoadFactor);
    return {
        mode,
        distanceKm,
        travelTimeHours,
        perPersonBdt,
        // Car fares cover the whole vehicle, not each passenger.
        perVehicleBdt: mode === 'car' ? round(distanceKm * rate.perKm * seasonalRoadFactor) : null,
        fareSource: 'estimated',
    };
}

/**
 * Build a full budget for a trip.
 *
 * @param {object} input
 * @param {object} input.from Resolved origin district.
 * @param {object} input.to Resolved destination district.
 * @param {number} input.people Number of travellers.
 * @param {number} input.days Number of days.
 * @param {boolean} input.roundTrip Whether the return leg is included.
 * @param {string} input.mode Primary transport mode: bus | train | car | mixed.
 * @param {string} input.style Travel style: Budget | Standard | Comfortable.
 * @param {number} input.travelDate YYYY-MM-DD travel date.
 */
export function estimateTripBudget({
    from, to, people = 2, days = 2, roundTrip = true,
    mode = 'mixed', style = 'Standard', travelDate = bangladeshDate(),
}) {
    const travellers = Math.max(1, Math.min(20, Math.floor(people) || 1));
    const tripDays = Math.max(1, Math.min(15, Math.floor(days) || 1));
    const daily = DAILY[style] || DAILY.Standard;
    const nights = Math.max(0, tripDays - 1);
    const rooms = Math.ceil(travellers / 2);
    const vehicles = mode === 'car' ? Math.ceil(travellers / VEHICLE_SEATS) : 0;

    const month = Number(String(travelDate).slice(5, 7));
    const seasonalRoadFactor = [11, 12, 1, 2].includes(month) ? 1.1 : 1;

    // Compare every mode so the reply can separate cheapest from fastest.
    const comparisons = ['bus', 'train', 'car'].map(m => estimateLeg(from, to, m, { seasonalRoadFactor }));
    const bus = comparisons.find(c => c.mode === 'bus');
    const train = comparisons.find(c => c.mode === 'train');
    const car = comparisons.find(c => c.mode === 'car');
    const cheapest = [...comparisons].sort((a, b) => a.perPersonBdt - b.perPersonBdt)[0];
    const fastest = [...comparisons].sort((a, b) => a.travelTimeHours - b.travelTimeHours)[0];

    const primaryMode = mode === 'mixed' ? cheapest.mode : (RATES[mode] ? mode : 'bus');
    const primary = comparisons.find(c => c.mode === primaryMode);
    const legs = roundTrip ? 2 : 1;

    const transportPerPerson = primary.perPersonBdt * legs;
    const transportBdt = primaryMode === 'car'
        ? primary.perVehicleBdt * legs * vehicles
        : transportPerPerson * travellers;

    const localTransportBdt = round(travellers * daily.local * tripDays);
    const foodBdt = round(travellers * daily.food * tripDays);
    const accommodationBdt = round(rooms * daily.hotelPerRoom * nights);

    const subtotalBdt = transportBdt + localTransportBdt + foodBdt + accommodationBdt;
    const contingencyBdt = Math.ceil(subtotalBdt * 0.1);
    const totalBdt = subtotalBdt + contingencyBdt;

    return {
        from: { id: from.id, name: from.name, nameBn: from.nameBn },
        to: { id: to.id, name: to.name, nameBn: to.nameBn },
        people: travellers,
        days: tripDays,
        nights,
        rooms,
        vehicles,
        roundTrip,
        style,
        mode: primaryMode,
        // One-way and return costs are reported separately.
        oneWayBdt: primaryMode === 'car'
            ? primary.perVehicleBdt * vehicles
            : primary.perPersonBdt * travellers,
        returnBdt: roundTrip
            ? (primaryMode === 'car' ? primary.perVehicleBdt * vehicles : primary.perPersonBdt * travellers)
            : 0,
        perPersonBdt: round(totalBdt / travellers),
        totalBdt,
        breakdown: {
            transportBdt,
            localTransportBdt,
            foodBdt,
            accommodationBdt,
            contingencyBdt,
        },
        legs: { oneWay: primary, return: roundTrip ? primary : null },
        comparisons: {
            bus, train, car, cheapest: cheapest.mode, fastest: fastest.mode,
        },
        provenance: {
            transport: 'estimated',
            localTransport: 'estimated allowance',
            food: 'estimated allowance',
            accommodation: 'estimated allowance',
            contingency: 'calculated (10%)',
        },
        note: 'Illustrative estimates. Actual costs depend on transport, accommodation and travel dates.',
    };
}

/**
 * Find nearby districts worth visiting, ordered by distance from a district.
 */
export function nearbyDistricts(district, districts, limit = 5) {
    if (!district || !Array.isArray(districts)) return [];
    return districts
        .filter(d => d.id !== district.id && validCoords(d))
        .map(d => ({
            id: d.id,
            name: d.name,
            nameBn: d.nameBn,
            mainAttraction: d.mainAttraction,
            distanceKm: calculateDistanceKm(district.lat, district.lng, d.lat, d.lng),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, limit);
}
