import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const seed = readJson('server/data/initial.json');
const catalogue = readJson('server/data/food-catalog.json');
const manifest = readJson('server/data/admin-content-import.json');
const foodImages = readJson('server/data/food-image-updates.json');
const placeImages = readJson('server/data/place-images.json');

test('administrator catalogue additions, deletion, and district corrections agree with seed', () => {
  assert.equal(seed.foods.length, 89);
  assert.equal(catalogue.length, 89);
  assert.equal(new Set(seed.foods.map(item => item.id)).size, 89);
  assert.equal(manifest.addedFoodIds.length, 10);
  assert.equal(manifest.deletedFoodIds.length, 1);
  const byId = new Map(seed.foods.map(item => [item.id, item]));
  for (const item of catalogue) {
    const { previousImageUrl, ...record } = item;
    assert.deepEqual(record, byId.get(record.id));
  }
  for (const id of manifest.addedFoodIds) assert.ok(byId.has(id));
  for (const id of manifest.deletedFoodIds) assert.ok(!byId.has(id));
  for (const {id, field, value} of manifest.foodNameUpdates) assert.equal(byId.get(id)[field], value);
  for (const {id, value} of manifest.foodDistrictUpdates) assert.equal(byId.get(id).districtId, value);
});

test('all 57 administrator images are bundled WebP files with matching migration URLs', () => {
  const foods = seed.foods.filter(item => item.imageUrl.startsWith('/public/images/admin-import/'));
  const places = seed.destinations.filter(item => item.imageUrl.startsWith('/public/images/admin-import/'));
  assert.equal(foods.length, 55);
  assert.equal(places.length, 2);
  for (const item of [...foods, ...places]) {
    const bytes = readFileSync('.' + item.imageUrl);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', item.id);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', item.id);
    const mappings = foods.includes(item) ? foodImages : placeImages;
    assert.ok(mappings.some(m => m.id === item.id && m.imageUrl === item.imageUrl &&
      m.previousImageUrl.startsWith('/public/images/admin-uploads/')), item.id);
  }
});
