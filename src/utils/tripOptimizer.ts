import { isTicketMode, makeFareLeg, normalizeLocation, type FarePreferences, type TransportLeg, type TransportMode } from './transportFares';

export interface GeoPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  estimatedCostBdt?: number;
  entryFeeBdt?: number;
  districtName?: string;
}

export interface TripConfig extends FarePreferences {
  startLocation: string;
  startLat: number;
  startLng: number;
  destinations: GeoPoint[];
  days: number;
  people: number;
  budgetBdt: number;
  travelStyle: 'Budget' | 'Standard' | 'Comfortable';
  transportMode: TransportMode;
  localTransportBdt?: number;
  optimize: boolean;
}

export interface DayPlan {
  day: number;
  title: string;
  stops: GeoPoint[];
  distanceKm: number;
  travelTimeHours: number | null;
}

export interface CostBreakdown {
  transportBdt: number;
  hotelBdt: number;
  foodBdt: number;
  entryFeesBdt: number;
  totalBdt: number;
  perPersonBdt: number;
  withinBudget: boolean | null;
}

export interface GeneratedItinerary {
  orderedDestinations: GeoPoint[];
  dayPlans: DayPlan[];
  costs: CostBreakdown;
  totalDistanceKm: number;
  transportLegs: TransportLeg[];
  missingFareCount: number;
}

export function calculateDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function optimizeRoute<T extends GeoPoint>(
  startLat: number,
  startLng: number,
  points: T[]
): T[] {
  if (points.length <= 1) return [...points];

  const remaining = [...points];
  const ordered: T[] = [];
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

export function generateItinerary(config: TripConfig): GeneratedItinerary {
  const orderedDestinations = config.optimize
    ? optimizeRoute(config.startLat, config.startLng, config.destinations)
    : [...config.destinations];

  const days = Math.max(1, config.days);
  const people = Math.max(1, config.people);
  const dayPlans: DayPlan[] = [];

  const perDayCount = Math.ceil(orderedDestinations.length / days);
  let prevLat = config.startLat;
  let prevLng = config.startLng;
  let totalDistanceKm = 0;
  let previousDistrict = config.startLocation;
  const transportLegs: TransportLeg[] = [];
  const addLeg = (nextDistrict: string, day: number) => {
    if (isTicketMode(config.transportMode) && normalizeLocation(previousDistrict) !== normalizeLocation(nextDistrict)) {
      transportLegs.push(makeFareLeg(config.transportMode, previousDistrict, nextDistrict, day, transportLegs.length, config));
    }
    previousDistrict = nextDistrict;
  };

  for (let d = 1; d <= days; d++) {
    const startIdx = (d - 1) * perDayCount;
    const stops = orderedDestinations.slice(startIdx, startIdx + perDayCount);

    let dayDist = 0;
    for (const stop of stops) {
      addLeg(stop.districtName || stop.name, d);
      dayDist += calculateDistanceKm(prevLat, prevLng, stop.lat, stop.lng);
      prevLat = stop.lat;
      prevLng = stop.lng;
    }

    if (d === days) {
      addLeg(config.startLocation, d);
      dayDist += calculateDistanceKm(prevLat, prevLng, config.startLat, config.startLng);
    }

    dayDist = Math.round(dayDist * 10) / 10;
    totalDistanceKm += dayDist;

    const speedKmh =
      config.transportMode === 'Train'
        ? 55
        : config.transportMode === 'Car'
        ? 50
        : config.transportMode === 'Bus'
        ? 42
        : 48;

    const travelTimeHours = config.transportMode === 'Plane' ? null : Math.round((dayDist / speedKmh) * 10) / 10;

    let title = `Day ${d}: Exploring`;
    if (d === 1 && stops.length > 0) {
      title = `Day 1: ${config.startLocation} → ${stops[0].districtName || stops[0].name}`;
    } else if (d === days && stops.length === 0) {
      title = `Day ${d}: Return to ${config.startLocation}`;
    } else if (stops.length > 0) {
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

  const styleMultiplier =
    config.travelStyle === 'Budget' ? 0.75 : config.travelStyle === 'Comfortable' ? 1.6 : 1.0;

  const missingFareCount = transportLegs.filter((leg) => leg.fareBdt === null).length;
  const localTransportBdt = Math.max(0, config.localTransportBdt || 0);
  // Ticket modes use the per-person price for each interdistrict leg, including the return.
  // Car and mixed transport retain the existing distance-based planning estimate.
  const transportBdt = Math.round(isTicketMode(config.transportMode)
    ? transportLegs.reduce((sum, leg) => sum + (leg.fareBdt ?? 0) * people, localTransportBdt)
    : totalDistanceKm * (config.transportMode === 'Car' ? 14 : 6.5 * people));
  const nights = Math.max(0, days - 1);
  const rooms = Math.ceil(people / 2);
  const hotelBdt = Math.round(nights * rooms * 2200 * styleMultiplier);
  const foodBdt = Math.round(days * people * 750 * styleMultiplier);
  const entryFeesBdt = orderedDestinations.reduce(
    (sum, dest) => sum + (dest.entryFeeBdt ?? 50) * people,
    0
  );

  const totalBdt = transportBdt + hotelBdt + foodBdt + entryFeesBdt;
  const perPersonBdt = Math.round(totalBdt / people);

  return {
    orderedDestinations,
    dayPlans,
    costs: {
      transportBdt,
      hotelBdt,
      foodBdt,
      entryFeesBdt,
      totalBdt,
      perPersonBdt,
      withinBudget: missingFareCount ? null : totalBdt <= config.budgetBdt,
    },
    totalDistanceKm,
    transportLegs,
    missingFareCount,
  };
}

export function calculateTravelStats(
  visitedDistrictIds: string[],
  allDistricts: { id: string; divisionId: string }[]
) {
  const visitedSet = new Set(visitedDistrictIds);
  const visitedCount = allDistricts.filter((d) => visitedSet.has(d.id)).length;
  const totalCount = allDistricts.length || 64;
  const percentage = Math.round((visitedCount / totalCount) * 100);

  const divisionMap = new Map<string, { total: number; visited: number }>();
  for (const d of allDistricts) {
    const entry = divisionMap.get(d.divisionId) || { total: 0, visited: 0 };
    entry.total += 1;
    if (visitedSet.has(d.id)) entry.visited += 1;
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
