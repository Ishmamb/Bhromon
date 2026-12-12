export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
}
export function optimizeRoute(startLat, startLng, points) {
    if (points.length <= 1)
        return [...points];
    const remaining = [...points];
    const ordered = [];
    let currentLat = startLat;
    let currentLng = startLng;
    while (remaining.length > 0) {
        let nearestIdx = 0;
        let nearestDist = Infinity;
        for (let i = 0; i < remaining.length; i++) {
            const d = calculateDistanceKm(currentLat, currentLng, remaining[i].lat, remaining[i].lng);
            if (d < nearestDist) {
                nearestDist = d;
                nearestIdx = i;
            }
        }
        const next = remaining.splice(nearestIdx, 1)[0];
        ordered.push(next);
        currentLat = next.lat;
        currentLng = next.lng;
    }
    return ordered;
}
// Planning assumptions in BDT, not live fares or hotel quotations.
// Public transport is priced per traveler; car rental/fuel per vehicle.
const COST_PROFILES = {
    Budget: { hotelPerRoom: 1400, foodPerPerson: 500, localPerPerson: 150 },
    Standard: { hotelPerRoom: 2200, foodPerPerson: 750, localPerPerson: 250 },
    Comfortable: { hotelPerRoom: 3500, foodPerPerson: 1200, localPerPerson: 400 },
};
const TRANSPORT_PROFILES = {
    Train: { ratePerKm: 3.5, distanceFactor: 1.25, speedKmh: 55 },
    Bus: { ratePerKm: 4, distanceFactor: 1.3, speedKmh: 42 },
    Car: { ratePerKm: 18, distanceFactor: 1.3, speedKmh: 50 },
    Mixed: { ratePerKm: 6.5, distanceFactor: 1.3, speedKmh: 48 },
};

export function estimateTripCosts(config, distanceKm, destinations) {
    const people = Math.max(1, Math.floor(config.people));
    const days = Math.max(1, Math.floor(config.days));
    const style = COST_PROFILES[config.travelStyle] || COST_PROFILES.Standard;
    const transport = TRANSPORT_PROFILES[config.transportMode] || TRANSPORT_PROFILES.Mixed;
    const isCar = config.transportMode === 'Car';
    const vehicles = isCar ? Math.ceil(people / 4) : 0;
    const nights = days - 1;
    const rooms = Math.ceil(people / 2);
    const hasTrip = destinations.length > 0;
    const transportBdt = hasTrip ? Math.round(distanceKm * transport.ratePerKm * (isCar ? vehicles : people)) : 0;
    const localTransportBdt = hasTrip && !isCar ? days * people * style.localPerPerson : 0;
    const hotelBdt = hasTrip ? nights * rooms * style.hotelPerRoom : 0;
    const foodBdt = hasTrip ? days * people * style.foodPerPerson : 0;
    const entryFeesBdt = destinations.reduce((sum, dest) => sum + (dest.entryFeeBdt ?? 50) * people, 0);
    const subtotalBdt = transportBdt + localTransportBdt + hotelBdt + foodBdt + entryFeesBdt;
    const contingencyBdt = Math.ceil(subtotalBdt * 0.1);
    const totalBdt = subtotalBdt + contingencyBdt;
    // A planning allowance, not a statistical confidence interval.
    const lowBdt = Math.round((subtotalBdt - entryFeesBdt) * 0.85 + entryFeesBdt);
    const highBdt = Math.max(totalBdt, Math.ceil((subtotalBdt - entryFeesBdt) * 1.3 + entryFeesBdt));
    return {
        transportBdt, localTransportBdt, hotelBdt, foodBdt, entryFeesBdt,
        subtotalBdt, contingencyBdt, totalBdt, lowBdt, highBdt,
        perPersonBdt: Math.round(totalBdt / people),
        withinBudget: totalBdt <= config.budgetBdt,
        budgetDifferenceBdt: config.budgetBdt - totalBdt,
        assumptions: { ...style, ratePerKm: transport.ratePerKm, distanceFactor: transport.distanceFactor,
            nights, rooms, vehicles, unknownFeeCount: destinations.filter(d => d.entryFeeBdt == null).length },
    };
}

export function generateItinerary(config) {
    const orderedDestinations = config.optimize
        ? optimizeRoute(config.startLat, config.startLng, config.destinations)
        : [...config.destinations];
    const days = Math.max(1, Math.floor(config.days));
    const transport = TRANSPORT_PROFILES[config.transportMode] || TRANSPORT_PROFILES.Mixed;
    const dayPlans = [];
    const perDayCount = Math.ceil(orderedDestinations.length / days);
    let prevLat = config.startLat;
    let prevLng = config.startLng;
    let totalDistanceKm = 0;
    for (let d = 1; d <= days; d++) {
        const startIdx = (d - 1) * perDayCount;
        const stops = orderedDestinations.slice(startIdx, startIdx + perDayCount);
        let dayDist = 0;
        for (const stop of stops) {
            dayDist += calculateDistanceKm(prevLat, prevLng, stop.lat, stop.lng);
            prevLat = stop.lat;
            prevLng = stop.lng;
        }
        if (d === days) {
            dayDist += calculateDistanceKm(prevLat, prevLng, config.startLat, config.startLng);
        }
        // Straight-line geography is adjusted to approximate real travel distance.
        dayDist = Math.round(dayDist * transport.distanceFactor * 10) / 10;
        totalDistanceKm += dayDist;
        const travelTimeHours = Math.round((dayDist / transport.speedKmh) * 10) / 10;
        let title = `Day ${d}: Exploring`;
        if (d === 1 && stops.length > 0) {
            title = `Day 1: ${config.startLocation} → ${stops[0].districtName || stops[0].name}`;
        }
        else if (d === days && stops.length === 0) {
            title = `Day ${d}: Return to ${config.startLocation}`;
        }
        else if (stops.length > 0) {
            title = `Day ${d}: ${stops.map((s) => s.name).join(' & ')}`;
        }
        dayPlans.push({
            day: d,
            title,
            stops,
            distanceKm: dayDist,
            travelTimeHours,
        });
    }
    totalDistanceKm = Math.round(totalDistanceKm * 10) / 10;
    return {
        orderedDestinations,
        dayPlans,
        costs: estimateTripCosts(config, totalDistanceKm, orderedDestinations),
        totalDistanceKm,
    };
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
