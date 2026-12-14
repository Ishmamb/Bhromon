// Deterministic travel-planning model shared by browser preview and server.
// Distances, travel speeds and seasonal adjustments are planning assumptions,
// not live navigation, timetables or quotations.
const round1 = x => Math.round(x * 10) / 10;
const radians = x => x * Math.PI / 180;
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
    const dLat = radians(lat2 - lat1), dLng = radians(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
    return round1(6371 * 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, a)))));
}
const distance = (a, b) => calculateDistanceKm(a.lat, a.lng, b.lat, b.lng);
const normal = value => String(value || '').trim().toLowerCase();
const PROFILES = {
    Budget: { hotelPerRoom: 1400, foodPerPerson: 500, localPerPerson: 150 },
    Standard: { hotelPerRoom: 2200, foodPerPerson: 750, localPerPerson: 250 },
    Comfortable: { hotelPerRoom: 3500, foodPerPerson: 1200, localPerPerson: 400 },
};
const TRANSPORT = {
    Train: { ratePerKm: 3.5, distanceFactor: 1.25, speed: 50 },
    Bus: { ratePerKm: 4, distanceFactor: 1.3, speed: 38 },
    Car: { ratePerKm: 18, distanceFactor: 1.3, speed: 45 },
    Mixed: { ratePerKm: 4, distanceFactor: 1.3, speed: 38 },
};
export function bangladeshDate(now = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
}
export function addDays(date, days) {
    if (!date) return '';
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}
export function seasonalProfile(date) {
    const month = Number(date?.slice(5, 7));
    if ([11, 12, 1, 2].includes(month))
        return { label: 'Peak season', hotel: 1.2, food: 1.05, local: 1.1, road: 1.1 };
    if ([6, 7, 8, 9].includes(month))
        return { label: 'Monsoon season', hotel: 1, food: 1, local: 1.1, road: 1.1 };
    return { label: 'Standard season', hotel: 1, food: 1, local: 1, road: 1 };
}

function districtOf(point, config) {
    return config.districts?.find(d => d.id === point.districtId);
}
function nearestNeighbor(start, points, legDistance) {
    const remaining = [...points], ordered = [];
    let current = start;
    while (remaining.length) {
        let index = 0;
        for (let i = 1; i < remaining.length; i++)
            if (legDistance(current, remaining[i]) < legDistance(current, remaining[index])) index = i;
        current = remaining.splice(index, 1)[0];
        ordered.push(current);
    }
    return ordered;
}
// Nearest neighbour is fast; 2-opt reverses intervals that reduce the complete
// round trip, including the return leg. Directional distances are supported.
function improveTour(start, ordered, legDistance) {
    const route = [start, ...ordered, start];
    const n = ordered.length;
    for (let pass = 0; pass < 12; pass++) {
        const reverseDelta = [0];
        for (let k = 0; k < route.length - 1; k++)
            reverseDelta.push(reverseDelta[k] + legDistance(route[k + 1], route[k]) - legDistance(route[k], route[k + 1]));
        let best = -0.05, bestI = -1, bestJ = -1;
        for (let i = 1; i <= n - 1; i++) for (let j = i + 1; j <= n; j++) {
            const delta = legDistance(route[i - 1], route[j]) + legDistance(route[i], route[j + 1])
                - legDistance(route[i - 1], route[i]) - legDistance(route[j], route[j + 1])
                + reverseDelta[j] - reverseDelta[i];
            if (delta < best) { best = delta; bestI = i; bestJ = j; }
        }
        if (bestI < 0) break;
        route.splice(bestI, bestJ - bestI + 1, ...route.slice(bestI, bestJ + 1).reverse());
    }
    return route.slice(1, -1);
}
export function optimizeRoute(startLat, startLng, points) {
    const start = { lat: startLat, lng: startLng };
    const result = nearestNeighbor(start, points, distance);
    return improveTour(start, result, distance);
}

function railReference(a, b, config) {
    const from = normal(a?.name), to = normal(b?.name);
    if (!from || !to || from === to) return null;
    // Existing catalogue is unverified. Reverse matches are only a guide to
    // corridor availability; they do not establish return services or fares.
    const rows = (config.trains || []).filter(t =>
        (normal(t.fromStation) === from && normal(t.toStation) === to) ||
        (normal(t.fromStation) === to && normal(t.toStation) === from));
    if (!rows.length) return null;
    const direct = rows.filter(t => normal(t.fromStation) === from && normal(t.toStation) === to);
    const candidates = direct.length ? direct : rows;
    const prices = candidates.map(t => t.fareBdt).filter(p => Number.isFinite(p) && p > 0 && p <= 100000);
    const durations = candidates.map(t => t.durationMins).filter(p => Number.isFinite(p) && p > 0 && p <= 1440);
    return { fareBdt: prices.length ? Math.max(...prices) : null, durationMins: durations.length ? Math.max(...durations) : null,
        directionConfirmed: direct.length > 0 };
}
function verifiedFare(a, b, config, date) {
    if (!a || !b || !date) return null;
    return (config.verifiedFares || []).filter(f => f.fromDistrictId === a.id && f.toDistrictId === b.id &&
        f.validFrom <= date && date <= f.validThrough).sort((a, b) => b.verifiedOn.localeCompare(a.verifiedOn))[0] || null;
}
function legModel(a, b, config, date) {
    const season = seasonalProfile(date);
    const mode = config.transportMode || 'Mixed';
    const same = Boolean(a.districtId && a.districtId === b.districtId);
    const from = districtOf(a, config), to = districtOf(b, config);
    const direct = distance(a, b);
    const realMode = mode === 'Car' ? 'Car' : same ? 'Local' : mode === 'Bus' ? 'Bus' : 'Train';
    const known = realMode === 'Train' ? verifiedFare(from, to, config, date) : null;
    const reference = realMode === 'Train' ? railReference(from, to, config) : null;
    const rail = realMode === 'Train' && Boolean(known || reference);
    const actualMode = realMode === 'Train' && !rail ? 'Bus' : realMode;
    let distanceKm, hours, farePerPerson, fareSource, localKm = 0;
    if (rail) {
        // Approximate travel via district headquarters, including the local
        // connectors at both ends rather than treating attractions as stations.
        localKm = round1((distance(a, from) + distance(to, b)) * 1.15);
        const corridorKm = round1(distance(from, to) * TRANSPORT.Train.distanceFactor);
        distanceKm = round1(corridorKm + localKm);
        // Reference duration is not a guaranteed schedule. Include transfer time.
        hours = Math.max(corridorKm / TRANSPORT.Train.speed, (reference?.durationMins || 0) / 60) + localKm / 25 + 0.75;
        farePerPerson = known?.fareBdt ?? reference?.fareBdt ?? corridorKm * TRANSPORT.Train.ratePerKm;
        fareSource = known ? 'verified' : reference?.fareBdt != null ? 'catalogue-reference' : 'estimated';
    } else {
        const factor = same ? 1.15 : TRANSPORT[actualMode]?.distanceFactor || 1.3;
        distanceKm = round1(direct * factor);
        hours = distanceKm / (same ? 25 : TRANSPORT[actualMode]?.speed || 38);
        if (actualMode === 'Local') {
            localKm = distanceKm;
            farePerPerson = 0;
            fareSource = 'local-allowance';
        } else {
            farePerPerson = distanceKm * TRANSPORT[actualMode].ratePerKm * season.road;
            fareSource = 'estimated';
        }
    }
    return {
        from: a.name, to: b.name, fromDistrictId: a.districtId || null, toDistrictId: b.districtId || null,
        mode: actualMode, distanceKm, localKm, travelTimeHours: round1(hours),
        fareUnitBdt: farePerPerson, fareUnit: actualMode === 'Car' ? 'vehicle' : 'person', fareSource,
        ...(known ? { sourceUrl: known.sourceUrl, fareClass: known.fareClass, verifiedOn: known.verifiedOn } : {}),
        ...(reference && !reference.directionConfirmed ? { directionUnconfirmed: true } : {}),
        fallback: mode === 'Train' && actualMode === 'Bus',
    };
}

// Allocate contiguous stops across the requested days. DP minimizes estimated
// overload first, then balances active hours; final day includes the return.
function allocateDays(legs, n, days) {
    const prefix = [0];
    for (let i = 0; i < n; i++) prefix.push(prefix[i] + legs[i].travelTimeHours + 2);
    const costs = Array.from({length: days + 1}, () => Array(n + 1).fill(Infinity));
    const parent = Array.from({length: days + 1}, () => Array(n + 1).fill(0));
    costs[0][0] = 0;
    for (let day = 1; day <= days; day++) {
        for (let end = 0; end <= n; end++) {
            if (day === days && end !== n) continue;
            for (let begin = 0; begin <= end; begin++) {
                if (!Number.isFinite(costs[day - 1][begin])) continue;
                const hours = prefix[end] - prefix[begin] + (day === days ? legs[n].travelTimeHours : 0);
                const overload = Math.max(0, hours - 10);
                const score = costs[day - 1][begin] + 1000 * overload ** 2 + hours ** 2 + (begin === end && end < n ? 0.01 : 0);
                if (score < costs[day][end]) { costs[day][end] = score; parent[day][end] = begin; }
            }
        }
    }
    const split = [];
    let end = n;
    for (let day = days; day > 0; day--) {
        const begin = parent[day][end];
        split.unshift([begin, end]);
        end = begin;
    }
    return split;
}

export function estimateTripCosts(config, distanceKm, destinations, dayPlans = []) {
    const people = Math.max(1, Math.floor(config.people)), days = Math.max(1, Math.floor(config.days));
    const style = PROFILES[config.travelStyle] || PROFILES.Standard;
    const mode = config.transportMode || 'Mixed', isCar = mode === 'Car';
    const vehicles = isCar ? Math.ceil(people / 4) : 0, rooms = Math.ceil(people / 2), nights = days - 1;
    const hasTrip = destinations.length > 0;
    const legs = dayPlans.flatMap(d => d.legs || []);
    const seasons = Array.from({length: days}, (_, i) => seasonalProfile(addDays(config.travelDate, i)));
    const transportBdt = !hasTrip ? 0 : legs.length
        ? Math.round(legs.reduce((sum, l) => sum + l.fareUnitBdt * (l.mode === 'Car' ? vehicles : people), 0))
        : Math.round(distanceKm * (TRANSPORT[mode] || TRANSPORT.Mixed).ratePerKm * (isCar ? vehicles : people));
    // The daily allowance is a floor. Long station transfers or local legs
    // are estimated per kilometre so they cannot disappear into that allowance.
    const localTransportBdt = hasTrip && !isCar ? seasons.reduce((sum, s, i) => {
        const localKm = (dayPlans[i]?.legs || []).reduce((n, l) => n + l.localKm, 0);
        return sum + Math.round(people * Math.max(style.localPerPerson, localKm * 5) * s.local);
    }, 0) : 0;
    const hotelBdt = hasTrip ? seasons.slice(0, nights).reduce((sum, s) => sum + Math.round(rooms * style.hotelPerRoom * s.hotel), 0) : 0;
    const foodBdt = hasTrip ? seasons.reduce((sum, s) => sum + Math.round(people * style.foodPerPerson * s.food), 0) : 0;
    const entryFeesBdt = destinations.reduce((sum, d) => sum + (d.entryFeeBdt ?? 50) * people, 0);
    const subtotalBdt = transportBdt + localTransportBdt + hotelBdt + foodBdt + entryFeesBdt;
    const contingencyBdt = Math.ceil(subtotalBdt * 0.1), totalBdt = subtotalBdt + contingencyBdt;
    const lowBdt = Math.round((subtotalBdt - entryFeesBdt) * 0.85 + entryFeesBdt);
    const highBdt = Math.max(totalBdt, Math.ceil((subtotalBdt - entryFeesBdt) * 1.3 + entryFeesBdt));
    return { transportBdt, localTransportBdt, hotelBdt, foodBdt, entryFeesBdt, subtotalBdt, contingencyBdt, totalBdt, lowBdt, highBdt,
        perPersonBdt: Math.round(totalBdt / people), withinBudget: totalBdt <= config.budgetBdt,
        budgetDifferenceBdt: config.budgetBdt - totalBdt,
        assumptions: { ...style, ratePerKm: (TRANSPORT[mode] || TRANSPORT.Mixed).ratePerKm, nights, rooms, vehicles,
            unknownFeeCount: destinations.filter(d => d.entryFeeBdt == null).length,
            seasons: [...new Set(seasons.map(s => s.label))], verifiedLegs: legs.filter(l => l.fareSource === 'verified').length,
            referenceLegs: legs.filter(l => l.fareSource === 'catalogue-reference').length,
            estimatedLegs: legs.filter(l => l.fareSource === 'estimated').length },
    };
}

export function generateItinerary(config) {
    const days = Math.max(1, Math.floor(config.days));
    const start = { id: '__start__', name: config.startLocation, lat: config.startLat, lng: config.startLng, districtId: config.startDistrictId };
    // Cache directional legs for the distance objective (including hub detours).
    const cache = new Map();
    const objective = (a, b) => {
        const key = JSON.stringify([a.id, b.id]);
        if (!cache.has(key)) cache.set(key, legModel(a, b, config, config.travelDate).distanceKm);
        return cache.get(key);
    };
    const selected = [...config.destinations];
    const n = selected.length;
    let ordered = selected;
    if (config.optimize && n > 1) {
        const nn = nearestNeighbor(start, selected, objective);
        const tourLength = stops => {
            const route = [start, ...stops, start];
            return route.slice(0, -1).reduce((sum, a, i) => sum + objective(a, route[i + 1]), 0);
        };
        // Never choose a worse tour under the departure-date distance model.
        const optimized = improveTour(start, nn, objective);
        ordered = tourLength(optimized) <= tourLength(selected) ? optimized : selected;
    }
    const points = [start, ...ordered, start];
    const legs = n ? points.slice(0, -1).map((p, i) => legModel(p, points[i + 1], config, config.travelDate)) : [];
    const segments = n ? allocateDays(legs, n, days) : Array.from({length: days}, () => [0, 0]);
    const dayPlans = segments.map(([begin, end], index) => {
        const date = addDays(config.travelDate, index), stops = ordered.slice(begin, end);
        const indices = Array.from({length: end - begin}, (_, k) => begin + k);
        if (n && index === days - 1) indices.push(n);
        const dayLegs = indices.map(i => legModel(points[i], points[i + 1], config, date));
        const distanceKm = round1(dayLegs.reduce((sum, leg) => sum + leg.distanceKm, 0));
        const travelTimeHours = round1(dayLegs.reduce((sum, leg) => sum + leg.travelTimeHours, 0));
        const activeHours = round1(travelTimeHours + stops.length * 2);
        const title = stops.length ? `Day ${index + 1}: ${stops.map(s => s.name).join(' & ')}`
            : index === days - 1 && n ? `Day ${index + 1}: Return to ${config.startLocation}` : `Day ${index + 1}: Leisure / rest`;
        return { day: index + 1, date, title, stops, legs: dayLegs, distanceKm, travelTimeHours, activeHours, overloaded: activeHours > 10 || travelTimeHours > 8 };
    });
    const totalDistanceKm = round1(dayPlans.reduce((sum, d) => sum + d.distanceKm, 0));
    const costs = estimateTripCosts(config, totalDistanceKm, ordered, dayPlans);
    const allLegs = dayPlans.flatMap(d => d.legs);
    const warnings = [];
    for (const day of dayPlans.filter(d => d.overloaded)) warnings.push({ code: 'OVERLOADED_DAY', message: `Day ${day.day} has about ${day.activeHours} active hours (${day.travelTimeHours} traveling); add days or remove stops.` });
    if (allLegs.some(l => l.fallback)) warnings.push({ code: 'RAIL_FALLBACK', message: 'No direct rail reference for some legs; estimated bus travel is included instead.' });
    if (allLegs.some(l => l.directionUnconfirmed)) warnings.push({ code: 'RAIL_DIRECTION', message: 'Some rail legs use the opposite-direction catalogue reference. Confirm service and fare before booking.' });
    if (n && !costs.withinBudget) warnings.push({ code: 'OVER_BUDGET', message: 'The group estimate exceeds your planned budget.' });
    if (n && costs.assumptions.seasons.includes('Monsoon season')) warnings.push({ code: 'MONSOON', message: 'Monsoon weather can disrupt road or boat access; check conditions before travel.' });
    return { orderedDestinations: ordered, dayPlans, costs, totalDistanceKm, warnings, isFeasible: !dayPlans.some(d => d.overloaded),
        assumptions: { distanceMethod: 'Haversine with mode-specific allowances; rail via district centres, not station-level navigation',
            visitHoursPerStop: 2, maxActiveHoursPerDay: 10, maxTravelHoursPerDay: 8,
            algorithm: config.optimize ? 'nearest-neighbour + closed-loop 2-opt + day partitioning' : 'manual order + day partitioning' } };
}
export function calculateTravelStats(visitedDistrictIds, allDistricts) {
    const visitedSet = new Set(visitedDistrictIds);
    const visitedCount = allDistricts.filter((d) => visitedSet.has(d.id)).length;
    const totalCount = allDistricts.length || 64;
    const percentage = Math.round((visitedCount / totalCount) * 100);
    const divisionMap = new Map();
    for (const d of allDistricts) {
        const entry = divisionMap.get(d.divisionId) || { total: 0, visited: 0 };
        entry.total += 1;
        if (visitedSet.has(d.id))
            entry.visited += 1;
        divisionMap.set(d.divisionId, entry);
    }
    let divisionsCompleted = 0;
    for (const entry of divisionMap.values()) {
        if (entry.total > 0 && entry.visited === entry.total) {
            divisionsCompleted += 1;
        }
    }
    return {
        visitedCount,
        totalCount,
        percentage,
        divisionsCompleted,
        totalDivisions: divisionMap.size,
    };
}
