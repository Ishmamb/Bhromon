import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceKm,
  optimizeRoute,
  generateItinerary,
  calculateTravelStats,
} from './tripOptimizer';

test('calculateDistanceKm computes accurate distance between Dhaka and Sylhet', () => {
  const dist = calculateDistanceKm(23.8103, 90.4125, 24.8949, 91.8687);
  assert.ok(dist > 180 && dist < 210, `Expected ~195km, got ${dist}`);
});

test('optimizeRoute orders destinations by nearest neighbor from start', () => {
  const points = [
    { id: 'far', name: 'Coxs Bazar', lat: 21.4272, lng: 92.0058 },
    { id: 'near', name: 'Sonargaon', lat: 23.6467, lng: 90.5983 },
    { id: 'mid', name: 'Cumilla', lat: 23.4607, lng: 91.1809 },
  ];
  const ordered = optimizeRoute(23.8103, 90.4125, points);
  assert.deepEqual(
    ordered.map((p) => p.id),
    ['near', 'mid', 'far']
  );
});

test('generateItinerary produces day plans and cost breakdown', () => {
  const result = generateItinerary({
    startLocation: 'Dhaka',
    startLat: 23.8103,
    startLng: 90.4125,
    destinations: [
      { id: '1', name: 'Ratargul', lat: 25.0014, lng: 91.9333, entryFeeBdt: 100, districtName: 'Sylhet' },
      { id: '2', name: 'Jaflong', lat: 25.1633, lng: 92.0175, entryFeeBdt: 50, districtName: 'Sylhet' },
    ],
    days: 3,
    people: 2,
    budgetBdt: 25000,
    travelStyle: 'Standard',
    transportMode: 'Train',
    optimize: true,
  });

  assert.equal(result.dayPlans.length, 3);
  assert.ok(result.costs.totalBdt > 0);
  assert.equal(result.costs.entryFeesBdt, 300);
  assert.equal(result.costs.perPersonBdt, Math.round(result.costs.totalBdt / 2));
});

test('calculateTravelStats computes visited districts and completed divisions', () => {
  const districts = [
    { id: 'd1', divisionId: 'div1' },
    { id: 'd2', divisionId: 'div1' },
    { id: 'd3', divisionId: 'div2' },
  ];
  const stats = calculateTravelStats(['d1', 'd2'], districts);
  assert.equal(stats.visitedCount, 2);
  assert.equal(stats.totalCount, 3);
  assert.equal(stats.percentage, 67);
  assert.equal(stats.divisionsCompleted, 1);
});

const baseConfig = {
  startLocation: 'Dhaka',
  startLat: 23.8103,
  startLng: 90.4125,
  destinations: [
    { id: '1', name: 'Ratargul', lat: 25.0014, lng: 91.9333, districtName: 'Sylhet', entryFeeBdt: 0 },
    { id: '2', name: 'Jaflong', lat: 25.1633, lng: 92.0175, districtName: 'Sylhet', entryFeeBdt: 0 },
  ],
  days: 2,
  people: 2,
  budgetBdt: 25000,
  travelStyle: 'Standard' as const,
  optimize: true,
};

test('bus fares use published directional tickets once per district, per passenger', () => {
  const result = generateItinerary({ ...baseConfig, transportMode: 'Bus', localTransportBdt: 500 });
  assert.equal(result.transportLegs.length, 2);
  assert.deepEqual(result.transportLegs.map((l) => [l.from, l.to, l.fareBdt]), [
    ['Dhaka', 'Sylhet', 760], ['Sylhet', 'Dhaka', 760],
  ]);
  assert.equal(result.costs.transportBdt, 760 * 4 + 500);
  assert.equal(result.costs.entryFeesBdt, 0);
  assert.equal(result.missingFareCount, 0);
  assert.equal(result.costs.withinBudget, true);
  const outbound = result.transportLegs[0];
  const upgraded = generateItinerary({
    ...baseConfig, transportMode: 'Bus',
    fareSelections: { [outbound.id]: outbound.options[1].id },
  });
  assert.equal(upgraded.costs.transportBdt, (900 + 760) * 2);
});

test('flight prices distinguish directions and normalize Cox’s Bazar district spelling', () => {
  const result = generateItinerary({ ...baseConfig, transportMode: 'Plane',
    destinations: [{ id: 'beach', name: 'Laboni Beach', districtName: 'Cox’s Bazar', lat: 21.4272, lng: 92.0058 }],
  });
  assert.equal(result.costs.transportBdt, (6949 + 4687) * 2);
  assert.equal(result.missingFareCount, 0);
  assert.equal(result.dayPlans[0].travelTimeHours, null);
  assert.ok(result.transportLegs.every((l) => l.quote?.travelDate === '2026-12-15'));
});

test('missing fare does not invent a rate, declare budget complete or silently use a zero ticket', () => {
  const result = generateItinerary({ ...baseConfig, transportMode: 'Plane' });
  assert.equal(result.missingFareCount, 2);
  assert.equal(result.costs.withinBudget, null);
  assert.equal(result.costs.transportBdt, 0);
  const [outbound, inbound] = result.transportLegs;
  const filled = generateItinerary({ ...baseConfig, transportMode: 'Plane',
    manualFares: { [outbound.id]: '4500', [inbound.id]: '5200' },
  });
  assert.equal(filled.costs.transportBdt, (4500 + 5200) * 2);
  assert.equal(filled.missingFareCount, 0);
  assert.equal(filled.costs.withinBudget, true);
  const invalid = generateItinerary({ ...baseConfig, transportMode: 'Plane',
    manualFares: { [outbound.id]: '-7', [inbound.id]: '0' },
  });
  assert.equal(invalid.missingFareCount, 2);
});

test('railway demo fares are optional and never silently treated as verified quotes', () => {
  const trains = [{
    id: 'train-1', name: 'Parabat Express', trainNumber: '709', fromStation: 'Dhaka',
    toStation: 'Sylhet', fareBdt: 375, durationMins: 390,
  }];
  const result = generateItinerary({ ...baseConfig, transportMode: 'Train', trains });
  assert.equal(result.missingFareCount, 2);
  const [outbound, inbound] = result.transportLegs;
  assert.equal(outbound.options[0].status, 'catalogue');
  assert.equal(inbound.options.length, 0);
  const priced = generateItinerary({ ...baseConfig, transportMode: 'Train', trains,
    fareSelections: { [outbound.id]: trains[0].id },
    manualFares: { [inbound.id]: '400' },
  });
  assert.equal(priced.costs.transportBdt, (375 + 400) * 2);
  assert.equal(priced.missingFareCount, 0);
});

test('car transport retains its distance-based estimate', () => {
  const result = generateItinerary({ ...baseConfig, transportMode: 'Car' });
  assert.equal(result.transportLegs.length, 0);
  assert.equal(result.costs.transportBdt, Math.round(result.totalDistanceKm * 14));
});

test('choosing manual bus quotes removes the default published price until supplied', () => {
  const result = generateItinerary({ ...baseConfig, transportMode: 'Bus' });
  const [outbound, inbound] = result.transportLegs;
  const changed = generateItinerary({ ...baseConfig, transportMode: 'Bus',
    fareSelections: { [outbound.id]: 'manual' },
    manualFares: { [inbound.id]: '1000' },
  });
  assert.equal(changed.missingFareCount, 1);
  assert.equal(changed.costs.transportBdt, 2000);
});
