import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDistanceKm, optimizeRoute, generateItinerary, calculateTravelStats, } from './tripOptimizer.js';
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
    assert.deepEqual(ordered.map((p) => p.id), ['near', 'mid', 'far']);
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

test('free entry fees set by an administrator stay free in the trip planner', () => {
    const trip = generateItinerary({
        startLocation: 'Dhaka', startLat: 23.81, startLng: 90.41,
        destinations: [{ id: 'free', name: 'Free place', lat: 23.8, lng: 90.4, entryFeeBdt: 0 }],
        days: 1, people: 2, budgetBdt: 20000, travelStyle: 'Standard', transportMode: 'Bus', optimize: false,
    });
    assert.equal(trip.costs.entryFeesBdt, 0);
});
