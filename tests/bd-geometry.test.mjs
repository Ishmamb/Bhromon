/**
 * Tests for the district geometry helpers.
 *
 * These back the locator map: the places that have no address of their own
 * are placed at a point inside their district's real boundary, so a marker
 * can never land in the sea or in a neighbouring district.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
    geometryBBox,
    geometryRings,
    pointInGeometry,
    pointInRing,
    pointInsideDistrict,
} from '../src/utils/bdGeometry.js';

const SQUARE = {
    type: 'Polygon',
    coordinates: [
        [
            [0, 0],
            [0, 10],
            [10, 10],
            [10, 0],
            [0, 0],
        ],
    ],
};

test('a point inside a ring is inside it, and a point outside is not', () => {
    assert.equal(pointInRing([5, 5], SQUARE.coordinates[0]), true);
    assert.equal(pointInRing([11, 5], SQUARE.coordinates[0]), false);
    assert.equal(pointInRing([-1, 5], SQUARE.coordinates[0]), false);
});

test('a point inside a geometry is inside it, and a point outside is not', () => {
    assert.equal(pointInGeometry([5, 5], SQUARE), true);
    assert.equal(pointInGeometry([50, 5], SQUARE), false);
});

test('a multipolygon is treated as the union of its parts', () => {
    const multi = {
        type: 'MultiPolygon',
        coordinates: [
            [
                [
                    [0, 0],
                    [0, 10],
                    [10, 10],
                    [10, 0],
                    [0, 0],
                ],
            ],
            [
                [
                    [20, 20],
                    [20, 30],
                    [30, 30],
                    [30, 20],
                    [20, 20],
                ],
            ],
        ],
    };
    assert.equal(geometryRings(multi).length, 2);
    assert.equal(pointInGeometry([5, 5], multi), true);
    assert.equal(pointInGeometry([25, 25], multi), true);
    assert.equal(pointInGeometry([15, 15], multi), false);
});

test('the bounding box of a geometry covers all of its corners', () => {
    assert.deepEqual(geometryBBox(SQUARE), [0, 0, 10, 10]);
});

test('a point is placed inside the district it belongs to', () => {
    const feature = {
        properties: { label: [5, 5] },
        geometry: SQUARE,
    };
    const point = pointInsideDistrict(feature, 'food-1');
    assert.ok(point, 'a point should be found');
    assert.equal(pointInGeometry([point[1], point[0]], SQUARE), true);
});

test('a point is never placed outside the district it belongs to', () => {
    /*
     * The centroid of this district sits outside its own shape, which is
     * what happens with the thin and oddly shaped districts around Dhaka.
     * The search has to widen out from it and still land inside.
     */
    const feature = {
        properties: { label: [50, 50] },
        geometry: SQUARE,
    };
    const point = pointInsideDistrict(feature, 'food-1');
    assert.ok(point);
    assert.equal(pointInGeometry([point[1], point[0]], SQUARE), true);
});

test('two different items in one district do not land on the same point', () => {
    const feature = {
        properties: { label: [5, 5] },
        geometry: SQUARE,
    };
    const first = pointInsideDistrict(feature, 'food-1');
    const second = pointInsideDistrict(feature, 'food-2');
    assert.ok(first && second);
    assert.notDeepEqual(first, second);
});

test('the same item always lands on the same point', () => {
    const feature = {
        properties: { label: [5, 5] },
        geometry: SQUARE,
    };
    assert.deepEqual(
        pointInsideDistrict(feature, 'food-1'),
        pointInsideDistrict(feature, 'food-1'),
    );
});

test('no point is offered for a district without a boundary', () => {
    assert.equal(pointInsideDistrict(null, 'food-1'), null);
    assert.equal(
        pointInsideDistrict({ properties: { label: [5, 5] }, geometry: null }, 'food-1'),
        null,
    );
});
