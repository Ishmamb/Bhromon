/**
 * Build the Bangladesh district boundary dataset used by the landing-page map.
 *
 * Source: geoBoundaries gbOpen BGD ADM2 — the 64 districts of Bangladesh.
 * Underlying authority: Bangladesh Bureau of Statistics (BBS) / OCHA ROAP.
 * Licence: CC BY-IGO 3.0.
 *
 * The result is written to `src/data/bdDistricts.js` as a GeoJSON FeatureCollection
 * whose properties carry the project's own district id, so the map can join each
 * polygon to the district row in the database.
 *
 * Usage: node scripts/build-bd-districts.mjs [--refresh]
 *
 * With --refresh the source GeoJSON is downloaded again and cached in
 * scripts/.cache/. Without it the cached copy is used, so the build stays
 * reproducible offline.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const cacheDir = path.join(here, '.cache');
const cacheFile = path.join(cacheDir, 'geoBoundaries-BGD-ADM2_simplified.geojson');

const SOURCE_URL =
    'https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/BGD/ADM2/geoBoundaries-BGD-ADM2_simplified.geojson';

const SOURCE_CREDIT =
    'geoBoundaries gbOpen BGD ADM2 (Bangladesh Bureau of Statistics / OCHA ROAP, CC BY-IGO 3.0)';

/*
 * Douglas-Peucker tolerance in degrees. 0.004 is roughly 450 m at this
 * latitude, which keeps every coastline and river bend recognisable while
 * cutting the payload to a size a landing page can afford.
 */
const SIMPLIFY_TOLERANCE = 0.004;

/*
 * Rings smaller than this are dropped. 0.0009 sq degrees is roughly a 1 km
 * square — below this a shape is smaller than a pixel on the map.
 */
const MIN_RING_AREA = 0.0009;

/**
 * District names as they differ between the source and the project database.
 *
 * Both sets are official names; they are the same districts written the way
 * each source spells them (Bangla Academy vs. English Board style), plus the
 * recent renames. The key is the normalised source name.
 */
const NAME_ALIASES = {
    chittagong: 'chattogram',
    comilla: 'cumilla',
    brahamanbaria: 'brahmanbaria',
    bogra: 'bogura',
    barisal: 'barishal',
    jessore: 'jashore',
    maulvibazar: 'moulvibazar',
    nawabganj: 'chapainawabganj',
    netrakona: 'netrokona',
};

/**
 * Normalise a district name for matching: lowercase, drop apostrophes and
 * everything that is not a letter.
 */
const normalize = (value) =>
    String(value ?? '')
        .toLowerCase()
        .replace(/['’`]/g, '')
        .replace(/[^a-z]/g, '');

async function loadGeoJson() {
    if (!process.argv.includes('--refresh') && fs.existsSync(cacheFile)) {
        return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    }

    process.stdout.write('Downloading geoBoundaries BGD ADM2 districts… ');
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

/** Area of a ring in square degrees — only used to compare relative sizes. */
function ringArea(ring) {
    let area = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        area += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
    }
    return area / 2;
}

/** Perpendicular distance from a point to a line segment. */
function pointToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    if (dx === 0 && dy === 0) return Math.hypot(px - ax, py - ay);
    const t = Math.max(
        0,
        Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)),
    );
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
                ring[i][0],
                ring[i][1],
                ring[first][0],
                ring[first][1],
                ring[last][0],
                ring[last][1],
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

/**
 * Simplify a polygon's outer ring while leaving its holes alone.
 *
 * Holes in these districts are river enclosures and enclaves; simplifying
 * them too aggressively would open up gaps in the fill.
 */
function simplifyPolygon(polygon, tolerance) {
    return polygon.map((ring, index) =>
        index === 0 ? simplifyRing(ring, tolerance) : ring,
    );
}

/**
 * Drop rings that are too small to see at map scale.
 *
 * Bangladesh's coastal districts carry many tiny river islands and sandbars.
 * At the zoom the landing map uses they are sub-pixel specks that cost
 * payload and add nothing, so anything under the threshold is discarded.
 */
function pruneSmallRings(geometry, minArea) {
    const polygons =
        geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

    const kept = [];
    for (const polygon of polygons) {
        const outer = polygon[0];
        if (Math.abs(ringArea(outer)) < minArea) continue;
        kept.push(polygon);
    }

    if (!kept.length) return null;
    if (kept.length === 1 && geometry.type === 'Polygon') {
        return { type: 'Polygon', coordinates: kept[0] };
    }
    return { type: 'MultiPolygon', coordinates: kept };
}

/**
 * Simplify every ring in a geometry.
 */
function simplifyGeometry(geometry, tolerance) {
    const polygons =
        geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    const simplified = polygons.map((polygon) => simplifyPolygon(polygon, tolerance));
    if (geometry.type === 'Polygon') {
        return { type: 'Polygon', coordinates: simplified[0] };
    }
    return { type: 'MultiPolygon', coordinates: simplified };
}

/** Every coordinate pair in a geometry, for computing the bounding box. */
function collectCoords(geometry) {
    const polygons =
        geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    const points = [];
    for (const polygon of polygons) {
        for (const ring of polygon) points.push(...ring);
    }
    return points;
}

/**
 * The total area of a geometry in square degrees, summing the outer rings
 * and subtracting the holes.
 */
function polygonArea(geometry) {
    const polygons =
        geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    let area = 0;
    for (const polygon of polygons) {
        polygon.forEach((ring, index) => {
            const ringSize = Math.abs(ringArea(ring));
            area += index === 0 ? ringSize : -ringSize;
        });
    }
    return area;
}

/** The centroid of the largest ring — a reliable label anchor for a district. */
function labelPoint(geometry) {
    const polygons =
        geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    let largest = polygons[0][0];
    for (const polygon of polygons) {
        if (Math.abs(ringArea(polygon[0])) > Math.abs(ringArea(largest))) {
            largest = polygon[0];
        }
    }
    let x = 0;
    let y = 0;
    for (const [lng, lat] of largest) {
        x += lng;
        y += lat;
    }
    return [x / largest.length, y / largest.length];
}

const geojson = await loadGeoJson();

// The project's own district ids, read from the database so the polygons join
// to real rows rather than to a hand-kept list that could drift.
const dbUrl = process.env.DATABASE_URL || 'file:./bhromon.sqlite';
process.env.DATABASE_URL = dbUrl;

const { PrismaClient } = await import('@prisma/client');
const prisma = new PrismaClient();
const districts = await prisma.district.findMany({
    select: { id: true, name: true, nameBn: true, lat: true, lng: true },
});
await prisma.$disconnect();

if (districts.length !== 64) {
    throw new Error(`Expected 64 districts in the database, found ${districts.length}.`);
}

const byNormalizedName = new Map(districts.map((d) => [normalize(d.name), d]));

const features = [];
const unmatched = [];

for (const feature of geojson.features) {
    const sourceName = feature.properties.shapeName;
    const normalized = normalize(sourceName);
    const alias = NAME_ALIASES[normalized];
    const district = byNormalizedName.get(alias ?? normalized);

    if (!district) {
        unmatched.push(sourceName);
        continue;
    }

    const keptGeometry = pruneSmallRings(feature.geometry, MIN_RING_AREA);
    if (!keptGeometry) {
        unmatched.push(`${sourceName} (pruned away)`);
        continue;
    }
    const geometry = simplifyGeometry(keptGeometry, SIMPLIFY_TOLERANCE);
    if (!geometry) {
        unmatched.push(`${sourceName} (pruned away)`);
        continue;
    }

    const coords = collectCoords(geometry);
    const lngs = coords.map((c) => c[0]);
    const lats = coords.map((c) => c[1]);

    /*
     * A rough measure of how big the district is on screen, used to decide
     * which names get a permanent label. Small districts would otherwise
     * print their name on top of their neighbours.
     */
    const area = Math.abs(polygonArea(geometry));

    features.push({
        type: 'Feature',
        properties: {
            id: district.id,
            name: district.name,
            nameBn: district.nameBn,
            // The centroid is where the map draws the district label.
            label: labelPoint(geometry).map((v) => Number(v.toFixed(4))),
            // Approximate area in square degrees, used to rank label priority.
            area: Number(area.toFixed(5)),
            bbox: [
                Number(Math.min(...lngs).toFixed(4)),
                Number(Math.min(...lats).toFixed(4)),
                Number(Math.max(...lngs).toFixed(4)),
                Number(Math.max(...lats).toFixed(4)),
            ],
        },
        geometry,
    });
}

if (unmatched.length) {
    throw new Error(`Could not match source districts: ${unmatched.join(', ')}`);
}

if (features.length !== 64) {
    throw new Error(`Expected 64 district features, built ${features.length}.`);
}

features.sort((a, b) => a.properties.name.localeCompare(b.properties.name));

// The bounding box of the whole country, used to frame the map.
const allLngs = features.flatMap((f) => [
    f.properties.bbox[0],
    f.properties.bbox[2],
]);
const allLats = features.flatMap((f) => [
    f.properties.bbox[1],
    f.properties.bbox[3],
]);

const bounds = {
    minLng: Number(Math.min(...allLngs).toFixed(4)),
    maxLng: Number(Math.max(...allLngs).toFixed(4)),
    minLat: Number(Math.min(...allLats).toFixed(4)),
    maxLat: Number(Math.max(...allLats).toFixed(4)),
};

// Round coordinates to three decimals (~110 m) to keep the payload small.
// That is well below the size of a district on screen, so the outline stays
// smooth at the zooms the landing map uses.
function roundCoords(value) {
    if (typeof value === 'number') return Number(value.toFixed(3));
    if (Array.isArray(value)) return value.map(roundCoords);
    return value;
}

const collection = {
    type: 'FeatureCollection',
    features: features.map((f) => ({
        type: 'Feature',
        properties: f.properties,
        geometry: roundCoords(f.geometry),
    })),
};

const output = `/**
 * Bangladesh district boundaries — the 64 districts, as GeoJSON.
 *
 * Source: geoBoundaries gbOpen BGD ADM2.
 * Underlying authority: Bangladesh Bureau of Statistics (BBS) / OCHA ROAP.
 * Licence: CC BY-IGO 3.0.
 *
 * GENERATED FILE — do not edit by hand.
 * Regenerate with: node scripts/build-bd-districts.mjs --refresh
 *
 * Each feature carries the project's own district id in \`properties.id\`, so a
 * polygon joins directly to the district row in the database. \`properties.label\`
 * is the centroid used to place the on-map label.
 */

export const BD_DISTRICTS = ${JSON.stringify(collection)};

export const BD_BOUNDS = ${JSON.stringify(bounds)};

export const BD_SOURCE = ${JSON.stringify(SOURCE_CREDIT)};

export const BD_SOURCE_URL = ${JSON.stringify(SOURCE_URL)};
`;

const target = path.join(repoRoot, 'src/data/bdDistricts.js');
fs.writeFileSync(target, output, 'utf8');

console.log(`Source: ${SOURCE_CREDIT}`);
console.log(`Districts: ${features.length}`);
console.log(
    `Bounds: lng ${bounds.minLng}–${bounds.maxLng}, lat ${bounds.minLat}–${bounds.maxLat}`,
);
console.log(
    `Aspect: ${((bounds.maxLng - bounds.minLng) / (bounds.maxLat - bounds.minLat)).toFixed(2)} : 1`,
);
console.log(`Payload: ${(output.length / 1024).toFixed(0)} KB`);
console.log(`Wrote ${path.relative(repoRoot, target)}`);
