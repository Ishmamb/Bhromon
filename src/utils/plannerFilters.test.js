import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plannerDistrictOptions, filterPlannerDestinations } from './plannerFilters.js';

const { divisions, districts, destinations } = JSON.parse(readFileSync('server/data/initial.json', 'utf8'));

test('all divisions and districts show every destination', () => {
    assert.equal(plannerDistrictOptions(districts).length, 64);
    assert.deepEqual(filterPlannerDestinations(destinations, districts), destinations);
});

test('all eight divisions restrict both district options and destination results', () => {
    assert.equal(divisions.length, 8);
    for (const division of divisions) {
        const options = plannerDistrictOptions(districts, division.id);
        assert.ok(options.length > 0);
        assert.ok(options.every(d => d.divisionId === division.id));
        const expected = destinations.filter(dest => options.some(d => d.id === dest.districtId));
        assert.ok(expected.length > 0);
        assert.deepEqual(filterPlannerDestinations(destinations, districts, division.id), expected);
    }
});

test('district filtering works independently and in combination with division', () => {
    for (const district of districts) {
        const expected = destinations.filter(dest => dest.districtId === district.id);
        assert.deepEqual(filterPlannerDestinations(destinations, districts, 'all', district.id), expected);
        assert.deepEqual(filterPlannerDestinations(destinations, districts, district.divisionId, district.id), expected);
        const otherDivision = divisions.find(division => division.id !== district.divisionId);
        assert.deepEqual(filterPlannerDestinations(destinations, districts, otherDivision.id, district.id), []);
    }
});

test('filtering leaves original destination and district collections unchanged', () => {
    const originalDestinations = structuredClone(destinations);
    const originalDistricts = structuredClone(districts);
    plannerDistrictOptions(districts, 'all', 'bn');
    filterPlannerDestinations(destinations, districts, 'div-dhaka', 'dist-dhaka');
    assert.deepEqual(destinations, originalDestinations);
    assert.deepEqual(districts, originalDistricts);
});
