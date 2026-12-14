import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDistanceKm, optimizeRoute, generateItinerary, calculateTravelStats, } from './tripOptimizer.js';
test('calculateDistanceKm computes accurate distance between Dhaka and Sylhet', () => {
    const dist = calculateDistanceKm(23.8103, 90.4125, 24.8949, 91.8687);
    assert.ok(dist > 180 && dist < 210, `Expected ~195km, got ${dist}`);
});
test('optimizeRoute includes every destination and improves the round trip', () => {
    const points = [
        { id: 'far', name: 'Coxs Bazar', lat: 21.4272, lng: 92.0058 },
        { id: 'near', name: 'Sonargaon', lat: 23.6467, lng: 90.5983 },
        { id: 'mid', name: 'Cumilla', lat: 23.4607, lng: 91.1809 },
    ];
    const ordered = optimizeRoute(23.8103, 90.4125, points);
    assert.deepEqual(ordered.map(p => p.id).sort(), points.map(p => p.id).sort());
    const start = { lat: 23.8103, lng: 90.4125 };
    const loopKm = stops => {
        const route = [start, ...stops, start];
        return route.slice(0,-1).reduce((sum, p, i) => sum + calculateDistanceKm(p.lat,p.lng,route[i+1].lat,route[i+1].lng),0);
    };
    const nearest = [points[1], points[2], points[0]];
    assert.ok(loopKm(ordered) < loopKm(nearest));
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

const exampleTrip = {
    startLocation: 'Dhaka', startLat: 23.81, startLng: 90.41,
    destinations: [{ id: '1', name: 'Test place', lat: 24.8, lng: 91.4, entryFeeBdt: 100 }],
    days: 3, people: 2, budgetBdt: 30000, travelStyle: 'Standard', transportMode: 'Bus', optimize: false,
};

test('trip estimate includes local travel, overnight rooms and contingency', () => {
    const { costs, totalDistanceKm } = generateItinerary(exampleTrip);
    assert.equal(costs.hotelBdt, 4400);
    assert.equal(costs.foodBdt, 4500);
    assert.equal(costs.localTransportBdt, 1500);
    assert.equal(costs.entryFeesBdt, 200);
    assert.equal(costs.transportBdt, Math.round(totalDistanceKm * 4 * 2));
    assert.equal(costs.contingencyBdt, Math.ceil(costs.subtotalBdt * 0.1));
    assert.equal(costs.totalBdt, costs.subtotalBdt + costs.contingencyBdt);
    assert.ok(costs.lowBdt <= costs.totalBdt && costs.totalBdt <= costs.highBdt);
    assert.equal(costs.budgetDifferenceBdt, exampleTrip.budgetBdt - costs.totalBdt);
});

test('car cost accounts for passenger capacity and day trips have no hotel cost', () => {
    const trip = (people) => generateItinerary({...exampleTrip, people, days: 1, transportMode: 'Car'}).costs;
    assert.equal(trip(4).transportBdt, trip(1).transportBdt);
    assert.ok(Math.abs(trip(5).transportBdt - 2 * trip(4).transportBdt) <= 1);
    assert.equal(trip(5).assumptions.vehicles, 2);
    assert.equal(trip(5).hotelBdt, 0);
    assert.equal(trip(5).localTransportBdt, 0);
});

test('style, route allowance, and empty destination selection affect estimates correctly', () => {
    const budget = generateItinerary({...exampleTrip, travelStyle: 'Budget'});
    const standard = generateItinerary(exampleTrip);
    const comfortable = generateItinerary({...exampleTrip, travelStyle: 'Comfortable'});
    assert.ok(budget.costs.totalBdt < standard.costs.totalBdt);
    assert.ok(standard.costs.totalBdt < comfortable.costs.totalBdt);
    const { startLat, startLng, destinations: [stop] } = exampleTrip;
    assert.ok(standard.totalDistanceKm > 2 * calculateDistanceKm(startLat, startLng, stop.lat, stop.lng));
    const empty = generateItinerary({...exampleTrip, destinations: []});
    assert.equal(empty.costs.totalBdt, 0);
    assert.equal(empty.totalDistanceKm, 0);
});
