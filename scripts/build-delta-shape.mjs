/**
 * Build the Bangladesh country outline used by the landing-page map.
 *
 * The source is Natural Earth 10m admin-0 countries, which is in the public
 * domain (no rights reserved). Only the Bangladesh feature is extracted and
 * simplified down to a small SVG path.
 *
 * The result is written to `src/data/deltaShape.js` as `DELTA_SHAPE_PATH`.
 *
 * Usage: node scripts/build-delta-shape.mjs [--refresh]
 *
 * With --refresh the Natural Earth GeoJSON is downloaded again and cached in
 * scripts/.cache/. Without it the cached copy is used, so the build stays
 * reproducible offline.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const cacheDir = path.join(here, '.cache');
const cacheFile = path.join(cacheDir, 'ne_10m_admin_0_countries.geojson');

const SOURCE_URL =
    'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson';

const refresh = process.argv.includes('--refresh');

async function loadGeoJson() {
    if (!refresh && fs.existsSync(cacheFile)) {
        return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    }

    process.stdout.write(`Downloading Natural Earth admin-0 countries… `);
    const response = await fetch(SOURCE_URL, {
        headers: { 'User-Agent': 'bhromon-build/1.0 (asset build script)' },
    });
    if (!response.ok) {
        throw new Error(`Source request failed: ${response.status}`);
    }
    const text = await response.text();
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(cacheFile, text, 'utf8');
    process.stdout.write(`${(text.length / 1024 / 1024).toFixed(1)} MB cached\n`);
    return JSON.parse(text);
}

/** Perpendicular distance from a point to a line segment. */
function pointToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    if (dx === 0 && dy === 0) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Ramer-Douglas-Peucker simplification, applied to a ring of [lng, lat] pairs.
 */
function simplifyRing(ring, tolerance) {
    if (ring.length < 3) return ring;

    const keep = new Uint8Array(ring.length);
    keep[0] = 1;
    keep[ring.length - 1] = 1;

    const stack = [[0, ring.length - 1]];
    while (stack.length) {
        const [first, last] = stack.pop();
        let maxDistance = 0;
        let split = -1;
        for (let i = first + 1; i < last; i += 1) {
            const distance = pointToSegment(
                ring[i][0], ring[i][1],
                ring[first][0], ring[first][1],
                ring[last][0], ring[last][1],
            );
            if (distance > maxDistance) {
                maxDistance = distance;
                split = i;
            }
        }
        if (maxDistance > tolerance && split !== -1) {
            keep[split] = 1;
            stack.push([first, split], [split, last]);
        }
    }

    return ring.filter((_, index) => keep[index]);
}

/** Signed area of a ring of [lng, lat] pairs. */
function ringArea(ring) {
    let area = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        area += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
    }
    return area / 2;
}

const geojson = await loadGeoJson();

const bangladesh = geojson.features.find((feature) => {
    const name = feature.properties?.NAME ?? feature.properties?.ADMIN ?? '';
    return name.toLowerCase() === 'bangladesh';
});

if (!bangladesh) {
    throw new Error('Bangladesh feature not found in the Natural Earth source.');
}

const geometry = bangladesh.geometry;
const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

const outerRings = polygons.map((polygon) => polygon[0]);

// Keep the mainland; Bangladesh has a few tiny offshore islands that would
// render as specks at map scale.
const largest = outerRings.reduce((best, ring) =>
    Math.abs(ringArea(ring)) > Math.abs(ringArea(best)) ? ring : best, outerRings[0]);

const simplified = simplifyRing(largest, 0.022);
const area = Math.abs(ringArea(simplified));

if (area < 1) {
    throw new Error('Simplified outline looks wrong — area is too small.');
}
if (simplified.length > 400) {
    throw new Error(
        `Outline has ${simplified.length} points — raise the simplification tolerance.`,
    );
}

// Project into the same viewBox convention the MapSection uses. The bounds
// are padded just enough that the outline does not touch the edges.
const PADDING = 0.18;
const OUTLINE_BOUNDS = { minLat: 20.739, maxLat: 26.624, minLng: 88.022, maxLng: 92.643 };
const BOUNDS = {
    minLat: OUTLINE_BOUNDS.minLat - PADDING,
    maxLat: OUTLINE_BOUNDS.maxLat + PADDING,
    minLng: OUTLINE_BOUNDS.minLng - PADDING,
    maxLng: OUTLINE_BOUNDS.maxLng + PADDING,
};
const VIEW_W = 720;
const VIEW_H = 900;

const toSvg = ([lng, lat]) => [
    ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * VIEW_W,
    ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * VIEW_H,
];

const svgPoints = simplified.map(toSvg);
const pathData = `${svgPoints
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')} Z`;

// The bounding box of the simplified outline, used by the map to place
// district points and rivers consistently.
const xs = svgPoints.map((p) => p[0]);
const ys = svgPoints.map((p) => p[1]);
const bbox = {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
};

const output = `/**
 * Bangladesh country outline, derived from Natural Earth 10m admin-0 countries
 * (public domain, no rights reserved).
 *
 * GENERATED FILE — do not edit by hand.
 * Regenerate with: node scripts/build-delta-shape.mjs --refresh
 *
 * This is a real national boundary, simplified for display. It is not a
 * district boundary map and does not claim to be one.
 */

export const DELTA_SHAPE_PATH =
    '${pathData}';

export const DELTA_SHAPE_BOUNDS = ${JSON.stringify(BOUNDS)};
export const DELTA_SHAPE_VIEW = { width: ${VIEW_W}, height: ${VIEW_H} };

export const DELTA_SHAPE_SOURCE =
    'Natural Earth 10m admin-0 countries (public domain)';
`;

const target = path.join(repoRoot, 'src/data/deltaShape.js');
fs.writeFileSync(target, output, 'utf8');

console.log(`Source: ${SOURCE_URL}`);
console.log(`Original ring points: ${largest.length}`);
console.log(`Simplified ring points: ${simplified.length}`);
console.log(`BBox: x ${bbox.minX.toFixed(1)}–${bbox.maxX.toFixed(1)}, y ${bbox.minY.toFixed(1)}–${bbox.maxY.toFixed(1)}`);
console.log(`Wrote ${path.relative(repoRoot, target)}`);
