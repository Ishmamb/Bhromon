import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const seed = readJson('server/data/initial.json');
const manifest = readJson('server/data/places-photo-import.json');
const mappings = readJson('server/data/place-images.json');
const destinations = new Map(seed.destinations.map(item => [item.id, item]));
const districts = new Map(seed.districts.map(item => [item.id, item]));

test('attraction uploads are valid WebP files with matching migration entries', () => {
  assert.equal(manifest.changedDestinations.length, 57);
  for (const item of manifest.changedDestinations) {
    assert.equal(destinations.get(item.id).imageUrl, item.imageUrl);
    const bytes = readFileSync('.' + item.imageUrl.split('?')[0]);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(mappings.some(m => m.id === item.id && m.previousImageUrl === item.submittedImageUrl && m.imageUrl === item.imageUrl), item.id);
  }
  assert.ok(manifest.skipped['dest-csv-210']);
  assert.ok(!destinations.get('dest-csv-210').imageUrl.includes('admin-import'));
});

test('district photos come from attractions in the same district', () => {
  assert.equal(manifest.districtThumbnails.length, 57);
  for (const item of manifest.districtThumbnails) {
    const spot = destinations.get(item.destinationId);
    assert.equal(spot.districtId, item.districtId);
    assert.equal(spot.imageUrl.split('?')[0], item.imageUrl);
    assert.equal(districts.get(item.districtId).imageUrl, item.imageUrl);
    assert.ok(mappings.some(m => m.id === item.districtId && m.previousImageUrl === item.previousImageUrl && m.imageUrl === item.imageUrl));
  }
});

test('all local catalogue photos still exist after cleanup', () => {
  assert.equal(seed.destinations.length, 243);
  assert.equal(seed.districts.length, 64);
  assert.equal(seed.foods.length, 89);
  for (const item of [...seed.destinations, ...seed.districts, ...seed.foods]) {
    if (item.imageUrl.startsWith('/public/')) {
      assert.ok(existsSync('.' + item.imageUrl.split('?')[0]), item.id);
    }
  }
});
