// Only accept fields that the admin content editor is allowed to change.
export const FOOD_TYPES = ['Famous Food', 'Sweets', 'Handicrafts', 'Traditional Products', 'Clothing'];
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
export class AdminValidationError extends Error {}

function fail(message) { throw new AdminValidationError(message); }
function text(value, label, max, required = false) {
  if (typeof value !== 'string') fail(label + ' must be text.');
  const result = value.trim();
  if (required && !result) fail(label + ' is required.');
  if (result.length > max) fail(label + ' is too long.');
  return result;
}
function number(value, label, min, max, integer = false) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    fail(label + ' is invalid.');
  }
  return value;
}
function photo(value) {
  const result = text(value, 'Photo URL', 2000);
  if (!result) return '';
  if (/^\/(?:public\/images|src\/assets\/images)\/[A-Za-z0-9_./%-]+(?:\?[^\s#]*)?$/.test(result) &&
      !decodeURIComponentSafe(result).split(/[/?#]/).includes('..')) return result;
  try {
    const url = new URL(result);
    if (url.protocol === 'https:' && !url.username && !url.password) return result;
  } catch {}
  fail('Use a local project image path or an HTTPS photo URL.');
}
function decodeURIComponentSafe(value) {
  try { return decodeURIComponent(value); } catch { return '..'; }
}
function adminFields(body, districts, creating, kind) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Invalid form data.');
  const output = {};
  const take = (key, handler, required = false) => {
    if (own(body, key)) output[key] = handler(body[key]);
    else if (creating && required) fail(key + ' is required.');
  };
  take('name', v => text(v, 'Name', 180, true), true);
  take('nameBn', v => text(v, 'Bangla name', 180));
  take('districtId', v => {
    if (typeof v !== 'string' || !districts.some(d => d.id === v)) fail('Select a valid district.');
    return v;
  }, true);
  take('description', v => text(v, 'Description', 8000));
  take('imageUrl', photo);
  if (kind === 'food') {
    take('type', v => {
      if (!FOOD_TYPES.includes(v)) fail('Invalid food or product type.');
      return v;
    });
    take('recognition', v => {
      const result = text(v, 'Recognition', 300);
      if (result.toLowerCase() === 'regional example') fail('Regional examples are no longer included in the catalogue.');
      return result;
    });
  } else {
    take('category', v => text(v, 'Category', 80, true), true);
    take('descriptionBn', v => text(v, 'Bangla description', 8000));
    for (const key of ['bestTime', 'nearbyHotels', 'nearbyRestaurants', 'transportInfo', 'safetyNotes', 'openingHours']) {
      take(key, v => text(v, key, 2000));
    }
    take('lat', v => number(v, 'Latitude', -90, 90));
    take('lng', v => number(v, 'Longitude', -180, 180));
    take('estimatedCostBdt', v => number(v, 'Estimated cost', 0, 100000000, true));
    take('entryFeeBdt', v => number(v, 'Entry fee', 0, 100000000, true));
    for (const key of ['isPopular', 'isHiddenGem', 'published']) {
      take(key, v => {
        if (typeof v !== 'boolean') fail(key + ' must be true or false.');
        return v;
      });
    }
  }
  return output;
}
export function destinationFields(body, districts, creating = false) { return adminFields(body, districts, creating, 'destination'); }
export function foodFields(body, districts, creating = false) { return adminFields(body, districts, creating, 'food'); }

export function uploadedImageExtension(contentType, bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 12) return null;
  if (contentType === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (contentType === 'image/png' && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if (contentType === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
