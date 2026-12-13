import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { foodFields } from '../server/adminValidation.js';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const seed = read('server/data/initial.json');
const corrections = read('server/data/language-corrections.json');
const bangla = /[\u0980-\u09ff]/u;
const latin = /[A-Za-z]/u;

test('every destination and food has a Bengali name and Bengali description', () => {
    for (const record of [...seed.destinations, ...seed.foods]) {
        assert.match(record.nameBn, bangla, record.id);
        assert.doesNotMatch(record.nameBn, latin, record.id);
        assert.match(record.descriptionBn, bangla, record.id);
        assert.doesNotMatch(record.descriptionBn, latin, record.id);
    }
    assert.equal(seed.destinations.length, 243);
    assert.equal(seed.foods.length, 89);
    for (const district of seed.districts) assert.doesNotMatch(district.nameBn, latin, district.id);
});

test('corrections agree with the seed and contain only public text fields', () => {
    for (const { table, id, fields } of corrections) {
        const item = seed[table].find(item => item.id === id);
        assert.ok(item, id);
        for (const [field, { previous, value }] of Object.entries(fields)) {
            assert.ok(['name','nameBn','description','descriptionBn','aboutBn','mainAttractionBn'].includes(field), field);
            assert.notEqual(value, previous);
            assert.equal(item[field], value, id);
        }
    }
});

test('food descriptions can be edited in Bengali and the catalogue matches the seed', () => {
    const descriptionBn = 'পরীক্ষামূলক বাংলা বর্ণনা';
    assert.equal(foodFields({ descriptionBn }, seed.districts).descriptionBn, descriptionBn);
    assert.throws(() => foodFields({ descriptionBn: 42 }, seed.districts));
    const catalogue = read('server/data/food-catalog.json');
    assert.equal(catalogue.length, seed.foods.length);
    for (const item of catalogue) {
        const { previousImageUrl, ...record } = item;
        assert.deepEqual(record, seed.foods.find(food => food.id === record.id));
    }
});
