import test from 'node:test';
import assert from 'node:assert/strict';
import { cloudinaryDeliveryUrl, getCloudinaryImage } from './cloudinaryImages.js';

const original = 'https://res.cloudinary.com/example/image/upload/v123/banglavoyage/photo.webp';
const entry = { url: original, width: 900, height: 600 };
const manifest = { '/public/images/places/test.webp': entry };
test('optimized Cloudinary URL uses automatic quality and format and never upscales', () => {
  assert.equal(cloudinaryDeliveryUrl(entry, 1200), 'https://res.cloudinary.com/example/image/upload/f_auto,q_auto:good,c_limit,w_900/v123/banglavoyage/photo.webp');
});
test('responsive delivery preserves the original URL mapping when there is a context label', () => {
  const image = getCloudinaryImage('/public/images/places/test.webp?photoContext=district', manifest);
  assert.match(image.srcSet, /w_320\/v123.* 320w/);
  assert.match(image.srcSet, /w_900\/v123.* 900w/);
  assert.equal(getCloudinaryImage('/public/images/places/test.webp', manifest, { compact: true }).sizes, '64px');
});
test('missing and untrusted assets stay on the existing local fallback', () => {
  assert.equal(getCloudinaryImage('/public/images/missing.webp', manifest), null);
  assert.equal(cloudinaryDeliveryUrl({ ...entry, url: 'https://example.org/image/upload/v123/foo.webp' }, 320), null);
});
