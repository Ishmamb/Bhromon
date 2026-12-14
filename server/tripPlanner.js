import { readFileSync } from 'node:fs';
import { bangladeshDate, generateItinerary, addDays } from '../src/utils/tripOptimizer.js';
import { validateTrip, RequestValidationError } from './validation.js';

const fail = message => { throw new RequestValidationError(message); };
export function isDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + 'T00:00:00Z');
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= '2000-01-01' && value <= '2100-12-31';
}
function officialRailSource(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password &&
            (url.hostname === 'railway.gov.bd' || url.hostname.endsWith('.railway.gov.bd') || url.hostname === 'railway.portal.gov.bd');
    } catch { return false; }
}
// A record is accepted only with directional district IDs, class, provenance
// and validity. The curator must have actually checked the cited publication.
// Merely setting the URL does not independently verify the fare.
export function usableVerifiedFares(records, districts, today = bangladeshDate()) {
    const ids = new Set(districts.map(d => d.id));
    return (Array.isArray(records) ? records : []).filter(f =>
        f && ids.has(f.fromDistrictId) && ids.has(f.toDistrictId) && f.fromDistrictId !== f.toDistrictId &&
        f.fareClass === 'Shovon Chair' && Number.isInteger(f.fareBdt) && f.fareBdt > 0 && f.fareBdt <= 100000 &&
        officialRailSource(f.sourceUrl) && isDate(f.verifiedOn) && isDate(f.validFrom) && isDate(f.validThrough) &&
        f.verifiedOn <= today && f.verifiedOn >= addDays(today, -180) && f.validFrom <= f.validThrough &&
        f.validThrough >= today);
}
const configured = JSON.parse(readFileSync(new URL('./data/verified-fares.json', import.meta.url), 'utf8')).fares;
const normalized = value => String(value || '').trim().toLowerCase();
function validCoords(p) {
    return Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
}
// Use only catalogue-owned destination records and district coordinates, never
// trust submitted coordinates, entry fees, fare data, route or cost totals.
export function planTrip(body, catalogue, { today = bangladeshDate(), verifiedFares = configured, requireTitle = false } = {}) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Expected a JSON object.');
    if (body.optimize !== undefined && typeof body.optimize !== 'boolean') fail('Optimize must be true or false.');
    // A client-submitted estimate is deliberately ignored, even if tampered with.
    const fields = validateTrip({ ...body, title: requireTitle ? body.title : body.title ?? 'Trip', totalEstimatedBdt: 0 }, catalogue.destinations);
    if (fields.destinationIds.length > 200) fail('Select no more than 200 destinations for one trip.');
    const travelDate = body.travelDate === undefined ? today : body.travelDate;
    if (!isDate(travelDate)) fail('Travel date must be a valid YYYY-MM-DD date.');
    const district = catalogue.districts.find(d => normalized(d.name) === normalized(fields.startLocation) ||
        normalized(d.id) === normalized(fields.startLocation) || d.nameBn === fields.startLocation);
    if (!district || !validCoords(district)) fail('Select a valid starting district.');
    const byId = new Map(catalogue.destinations.map(d => [d.id, d]));
    const districtNames = new Map(catalogue.districts.map(d => [d.id, d.name]));
    const points = fields.destinationIds.map(id => {
        const d = byId.get(id);
        if (!validCoords(d)) fail('A selected destination is missing valid coordinates.');
        return { id: d.id, name: d.name, nameBn: d.nameBn, districtId: d.districtId, districtName: districtNames.get(d.districtId) || '',
            lat: d.lat, lng: d.lng, entryFeeBdt: Number.isInteger(d.entryFeeBdt) && d.entryFeeBdt >= 0 ? d.entryFeeBdt : null };
    });
    const itinerary = generateItinerary({
        ...fields, startLocation: district.name, startDistrictId: district.id, startLat: district.lat, startLng: district.lng,
        destinations: points, districts: catalogue.districts.filter(validCoords), trains: catalogue.trains,
        verifiedFares: usableVerifiedFares(verifiedFares, catalogue.districts, today), travelDate, optimize: body.optimize === true,
    });
    if (!Number.isSafeInteger(itinerary.costs.totalBdt) || itinerary.costs.totalBdt > 2147483647)
        fail('The trip estimate is too large. Reduce the number of travelers or destinations.');
    return { fields: { ...fields, startLocation: district.name, destinationIds: itinerary.orderedDestinations.map(d => d.id),
        totalEstimatedBdt: itinerary.costs.totalBdt }, travelDate, itinerary };
}
