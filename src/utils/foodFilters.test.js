import test from 'node:test';
import assert from 'node:assert/strict';
import { filterFoods, foodDistrictOptions, DEFAULT_FOOD_FILTERS } from './foodFilters.js';

const divisions = [
    { id: 'dhaka', name: 'Dhaka', nameBn: 'ঢাকা' },
    { id: 'rajshahi', name: 'Rajshahi', nameBn: 'রাজশাহী' },
];
const districts = [
    { id: 'd-dhaka', name: 'Dhaka', nameBn: 'ঢাকা', divisionId: 'dhaka' },
    { id: 'd-tangail', name: 'Tangail', nameBn: 'টাঙ্গাইল', divisionId: 'dhaka' },
    { id: 'd-natore', name: 'Natore', nameBn: 'নাটোর', divisionId: 'rajshahi' },
    { id: 'd-empty', name: 'Empty', divisionId: 'dhaka' },
];
const foods = [
    { id: 'b', name: 'Bakarkhani', nameBn: 'বাকরখানি', type: 'Famous Food', districtId: 'd-dhaka' },
    { id: 'z', name: 'Zamindari Sari', nameBn: 'শাড়ি', type: 'Clothing', districtId: 'd-tangail' },
    { id: 'k', name: 'Kachagolla', nameBn: 'কাঁচাগোল্লা', type: 'Sweets', districtId: 'd-natore' },
    { id: 'a', name: 'Aarong craft', nameBn: 'কারুশিল্প', type: 'Handicrafts', districtId: 'd-dhaka' },
];
const ids = (filters = {}, saved = []) => filterFoods(foods, districts, divisions, filters, saved).map(f => f.id);

test('food and product groups combine with category and location', () => {
    assert.deepEqual(ids({group:'foods'}), ['b','k']);
    assert.deepEqual(ids({group:'products'}), ['z','a']);
    assert.deepEqual(ids({group:'foods',type:'Sweets',division:'rajshahi',district:'d-natore'}), ['k']);
    assert.deepEqual(ids({group:'products',type:'Sweets'}), []);
    assert.deepEqual(ids({division:'dhaka'}), ['b','z','a']);
});
test('district options contain only districts with catalogue items in the selected division', () => {
    assert.deepEqual(foodDistrictOptions(foods, districts, 'dhaka').map(d=>d.id), ['d-dhaka','d-tangail']);
    assert.deepEqual(foodDistrictOptions(foods, districts, 'rajshahi').map(d=>d.id), ['d-natore']);
    assert.equal(foodDistrictOptions(foods, districts).length, 3);
});
test('search handles multiple terms, location, category and Bangla', () => {
    assert.deepEqual(ids({query:'  rajshahi sweets  '}), ['k']);
    assert.deepEqual(ids({query:'নাটোর মিষ্টি'}), ['k']);
    assert.deepEqual(ids({query:'ঢাকা বাকরখানি'}), ['b']);
    assert.deepEqual(ids({query:'not present'}), []);
});
test('saved filtering and sorting compose without mutating the catalogue', () => {
    assert.deepEqual(ids({savedOnly:true,group:'products'}, ['b','a']), ['a']);
    assert.deepEqual(ids({savedOnly:true}, []), []);
    assert.deepEqual(ids({sort:'name-asc'}), ['a','b','k','z']);
    assert.deepEqual(ids({sort:'name-desc'}), ['z','k','b','a']);
    assert.deepEqual(ids({sort:'district'}), ['a','b','k','z']);
    assert.deepEqual(ids(DEFAULT_FOOD_FILTERS), ['b','z','k','a']);
});
