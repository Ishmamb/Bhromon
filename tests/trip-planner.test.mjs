import test from 'node:test';
import assert from 'node:assert/strict';
import { generateItinerary, bangladeshDate } from '../src/utils/tripOptimizer.js';
import { planTrip, usableVerifiedFares } from '../server/tripPlanner.js';

const districts = [
    { id: 'dhaka', name: 'Dhaka', lat: 23.8103, lng: 90.4125 },
    { id: 'sylhet', name: 'Sylhet', lat: 24.8949, lng: 91.8687 },
    { id: 'cox', name: 'Cox’s Bazar', lat: 21.4272, lng: 92.0058 },
];
const destinations = [
    { id: 'local', name: 'Local Museum', districtId: 'dhaka', lat: 23.8, lng: 90.4, published: true, entryFeeBdt: 0 },
    { id: 'tea', name: 'Tea Garden', districtId: 'sylhet', lat: 24.95, lng: 91.92, published: true, entryFeeBdt: 50 },
    { id: 'beach', name: 'Sea Beach', districtId: 'cox', lat: 21.43, lng: 92.01, published: true, entryFeeBdt: 100 },
    { id: 'draft', name: 'Draft', districtId: 'dhaka', lat: 23.8, lng: 90.4, published: false },
];
const catalogue = { districts, destinations, trains: [{ fromStation: 'Dhaka', toStation: 'Sylhet', durationMins: 400, fareBdt: 375 }] };
const base = { title: 'Test', startLocation: 'Dhaka', destinationIds: ['tea'], days: 3, people: 2, budgetBdt: 30000,
    transportMode: 'Train', travelStyle: 'Standard', travelDate: '2026-12-14', optimize: true };
const options = { today: '2026-12-14', verifiedFares: [] };
const plan = (body = {}, opts = options) => planTrip({ ...base, ...body }, catalogue, opts);
test('server uses catalog data rather than client-supplied total, location, fees or fares', () => {
    const original = plan();
    const tampered = plan({ totalEstimatedBdt: 1, startLat: 0, startLng: 0, entryFeeBdt: 0,
        verifiedFares: [{ fareBdt: 1 }], destinations: [{id:'tea', lat: 0, lng: 0}] });
    assert.deepEqual(tampered, original);
    assert.equal(original.itinerary.costs.entryFeesBdt, 100);
    assert.ok(original.fields.totalEstimatedBdt > 1);
});
test('invalid start, date, destination and optimization inputs are rejected', () => {
    for (const changes of [{startLocation:'Invalid'}, {travelDate:'2026-02-30'}, {travelDate:''}, {destinationIds:['draft']}, {optimize:'true'}])
        assert.throws(() => plan(changes));
});
test('peak season and date transitions adjust lodging and transport assumptions', () => {
    const peak = plan({ travelDate: '2026-12-14', transportMode:'Bus' }).itinerary;
    const shoulder = plan({ travelDate: '2027-03-14', transportMode:'Bus' }).itinerary;
    assert.ok(peak.costs.hotelBdt > shoulder.costs.hotelBdt);
    assert.ok(peak.costs.foodBdt > shoulder.costs.foodBdt);
    assert.ok(peak.costs.transportBdt > shoulder.costs.transportBdt);
    const transition = plan({ travelDate:'2027-02-28', days:3 }).itinerary;
    assert.deepEqual(transition.dayPlans.map(d=>d.date), ['2027-02-28','2027-03-01','2027-03-02']);
    assert.equal(transition.costs.hotelBdt, 2640 + 2200);
    assert.deepEqual(transition.costs.assumptions.seasons, ['Peak season','Standard season']);
    assert.equal(bangladeshDate(new Date('2026-12-14T20:00:00Z')), '2026-12-15');
});
test('unverified rail corridor references are explicit and unsupported rail falls back to bus', () => {
    const route = plan().itinerary;
    const legs = route.dayPlans.flatMap(day=>day.legs);
    assert.equal(legs.length, 2);
    assert.ok(legs.every(l=>l.mode === 'Train' && l.fareSource === 'catalogue-reference'));
    assert.equal(route.costs.assumptions.verifiedLegs, 0);
    assert.ok(route.warnings.some(w=>w.code === 'RAIL_DIRECTION'));
    const fallback = plan({ destinationIds: ['beach'] }).itinerary;
    assert.ok(fallback.dayPlans.flatMap(d=>d.legs).every(l=>l.mode === 'Bus'));
    assert.ok(fallback.warnings.some(w=>w.code === 'RAIL_FALLBACK'));
});
test('only separately sourced, directional, fresh, date-valid official fare fixtures are accepted', () => {
    // Synthetic fixture; this is not an actual fare and is never in production data.
    const fare = {fromDistrictId:'dhaka', toDistrictId:'sylhet', fareBdt: 500, fareClass:'Shovon Chair',
        sourceUrl:'https://railway.gov.bd/example-test-only', verifiedOn:'2026-12-13', validFrom:'2026-12-01', validThrough:'2027-01-01'};
    const invalid = [
        {...fare, sourceUrl:'https://example.com/fare'},
        {...fare, verifiedOn:'2025-12-13'},
        {...fare, validThrough:'2026-12-01'},
        {...fare, fareClass:'Unknown'},
        {...fare, fromDistrictId:'unknown'},
    ];
    assert.deepEqual(usableVerifiedFares([fare,...invalid], districts, options.today), [fare]);
    const route = plan({}, {...options, verifiedFares:[fare,...invalid]}).itinerary;
    assert.equal(route.costs.assumptions.verifiedLegs, 1);
    const legs = route.dayPlans.flatMap(d=>d.legs);
    assert.equal(legs[0].fareUnitBdt, 500);
    assert.equal(legs[1].fareSource, 'catalogue-reference');
    assert.equal(plan({travelDate:'2027-02-01'}, {...options, verifiedFares:[fare]}).itinerary.costs.assumptions.verifiedLegs, 0);
});
test('same-district public transport uses local allowance, not intercity fares', () => {
    const route = plan({ destinationIds:['local'], days:1 }).itinerary;
    assert.ok(route.totalDistanceKm > 0);
    assert.equal(route.costs.transportBdt, 0);
    assert.ok(route.costs.localTransportBdt > 0);
    assert.equal(route.costs.entryFeesBdt, 0);
});
test('round trip includes every stop once, honors manual ordering and warns on overload', () => {
    const order = ['beach','local','tea'];
    const manual = plan({destinationIds:order, optimize:false, days:1}).itinerary;
    const optimized = plan({destinationIds:order, optimize:true, days:1}).itinerary;
    assert.deepEqual(manual.orderedDestinations.map(d=>d.id), order);
    assert.deepEqual(optimized.orderedDestinations.map(d=>d.id).sort(), [...order].sort());
    assert.ok(optimized.totalDistanceKm <= manual.totalDistanceKm);
    assert.equal(optimized.dayPlans.flatMap(d=>d.stops).length, 3);
    assert.equal(optimized.dayPlans.flatMap(d=>d.legs).at(-1).to, 'Dhaka');
    assert.equal(manual.isFeasible, false);
    assert.ok(manual.warnings.some(w=>w.code==='OVERLOADED_DAY'));
});
test('extra days balance active hours while return stays on the final day', () => {
    const config = {startLocation:'Dhaka',startLat:23.81,startLng:90.41, startDistrictId:'dhaka',destinations: destinations.slice(0,2),
        districts, trains:catalogue.trains, people:2,budgetBdt:30000,travelStyle:'Standard',transportMode:'Bus',optimize:true};
    const one = generateItinerary({...config,days:1});
    const three = generateItinerary({...config,days:3});
    assert.ok(Math.max(...three.dayPlans.map(p=>p.activeHours)) < one.dayPlans[0].activeHours);
    assert.equal(three.dayPlans.at(-1).legs.at(-1).to, 'Dhaka');
    assert.deepEqual(three.dayPlans.flatMap(p=>p.stops).map(d=>d.id).sort(), ['local','tea']);
});
