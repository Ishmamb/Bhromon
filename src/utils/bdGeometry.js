/**
 * Helpers for placing a point inside a district's real boundary.
 *
 * The catalogue records food and products against a district but does not
 * give them a coordinate, so a food marker cannot be pinned to a known
 * address. Instead it is scattered inside the district's own polygon, at a
 * point that is genuinely within the boundary. The scatter is deterministic
 * — the same food always lands in the same place — so the map does not
 * shuffle itself on every render.
 */

/**
 * Flatten a GeoJSON geometry into a list of rings. A ring is a closed
 * sequence of [lng, lat] pairs.
 */
export function geometryRings(geometry) {
    if (!geometry) return [];
    if (geometry.type === 'Polygon') return geometry.coordinates;
    if (geometry.type === 'MultiPolygon') {
        return geometry.coordinates.flatMap((polygon) => polygon);
    }
    return [];
}

/**
 * The even-odd ray casting test: is the point inside this ring?
 */
export function pointInRing([px, py], ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        const intersects = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
        if (intersects) inside = !inside;
    }
    return inside;
}

/**
 * Is the point inside any of the geometry's rings?
 */
export function pointInGeometry([lng, lat], geometry) {
    for (const ring of geometryRings(geometry)) {
        if (pointInRing([lng, lat], ring)) return true;
    }
    return false;
}

/**
 * The bounding box of a geometry, as [minLng, minLat, maxLng, maxLat].
 */
export function geometryBBox(geometry) {
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;

    for (const ring of geometryRings(geometry)) {
        for (const [lng, lat] of ring) {
            if (lng < minLng) minLng = lng;
            if (lat < minLat) minLat = lat;
            if (lng > maxLng) maxLng = lng;
            if (lat > maxLat) maxLat = lat;
        }
    }

    return [minLng, minLat, maxLng, maxLat];
}

/**
 * A small deterministic hash, so the same id always produces the same
 * scatter without needing a random number generator.
 */
function hashString(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
        hash ^= value.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

/**
 * Find a point inside the district's boundary for a catalogue item.
 *
 * The search walks a golden-angle spiral outward from the district's own
 * centroid and stops at the first point that is genuinely inside the
 * polygon, so the marker can never land in the sea or in a neighbouring
 * district. The spiral is seeded from the item's id, so the same food
 * always lands in the same place and the map does not shuffle itself on
 * every render.
 *
 * Returns null when the district has no usable geometry.
 */
export function pointInsideDistrict(feature, itemId) {
    if (!feature?.geometry) return null;

    const rings = geometryRings(feature.geometry);
    if (rings.length === 0) return null;

    /*
     * The centroid the boundary file carries is the starting point. It is
     * often just outside a thin or oddly shaped district, so the search
     * widens outwards from there.
     */
    const [centerLng, centerLat] = feature.properties.label ?? [];
    if (centerLng === undefined || centerLat === undefined) return null;

    const [minLng, minLat, maxLng, maxLat] = geometryBBox(feature.geometry);
    const spread = Math.max(maxLng - minLng, maxLat - minLat) || 0.2;

    const hash = hashString(String(itemId));

    /*
     * The spiral's starting radius is scaled by the hash, so two different
     * items in the same district begin their search at different distances
     * from the centre and therefore land in different places. Without this
     * every item would settle on the first spiral point that happened to
     * fall inside the polygon, which is the same point for all of them.
     */
    const startRadius = spread * 0.04 * (0.25 + (hash % 1000) / 1000);
    const startAngle = ((hash >>> 10) % 360) * (Math.PI / 180);

    /*
     * How far the spiral is allowed to reach. The centroid of a district
     * can sit well outside its own shape — the boundary file's label for a
     * thin district can be in the sea — so the search has to be able to
     * travel far enough to reach the boundary from wherever it started.
     */
    const reach = Math.hypot(centerLng - minLng, centerLat - minLat);

    for (let step = 0; step < 240; step += 1) {
        /*
         * A golden-angle spiral. The radius grows with the square root of
         * the step so the points are spread evenly over the area rather
         * than bunched at the centre, and the search eventually reaches
         * the edge of a district that is wide but thin.
         */
        const angle = startAngle + step * 2.399963;
        const radius =
            startRadius + (spread * 0.55 + reach) * Math.sqrt(step / 240);
        const lng = centerLng + Math.cos(angle) * radius;
        const lat = centerLat + Math.sin(angle) * radius;

        if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) continue;
        if (pointInGeometry([lng, lat], feature.geometry)) return [lat, lng];
    }

    return null;
}
