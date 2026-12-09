import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {latLngToCell} from 'h3-js';
import {
    filterCarRoads,
    roadLineWidth,
    splitRoadSegments,
    tileToLatLng,
} from '../src/map/road-segments.ts';

test('major roads have a visible minimum width at continent scale only', () => {
    const continent = {x: 4, y: 4, z: 3};
    const local = {x: 8192, y: 8192, z: 14};
    assert.ok(roadLineWidth('motorway', continent) > 1000);
    assert.ok(roadLineWidth('street', continent) > 600);
    assert.equal(roadLineWidth('motorway', local), 1000);
    assert.equal(roadLineWidth('street', local), 600);
    assert.equal(roadLineWidth('minor', continent), 1);
});

test('tile coordinates convert to wrapped Web Mercator latitude and longitude', () => {
    assert.deepEqual(tileToLatLng([0.5, 0.5], {x: 0, y: 0, z: 0}), [0, 0]);
    assert.deepEqual(tileToLatLng([0, 0], {x: 2, y: 1, z: 1}), [0, -180]);
    assert.ok(
        Math.abs(tileToLatLng([0, 0], {x: 0, y: 0, z: 0})[0] - 85.05112878) <
            1e-8,
    );
});

test('splits roads at cell boundaries while preserving geometry and properties', () => {
    const tile = {x: 512, y: 512, z: 10};
    const road = {
        type: 'Feature',
        id: 7,
        properties: {class: 'street', name: 'Main'},
        geometry: {
            type: 'LineString',
            coordinates: [
                [0.1, 0.5],
                [0.9, 0.5],
            ],
        },
    };
    const segments = splitRoadSegments([road], tile, 8);
    assert.ok(segments.length > 1);
    assert.deepEqual(
        segments[0].geometry.coordinates[0],
        road.geometry.coordinates[0],
    );
    assert.deepEqual(
        segments.at(-1).geometry.coordinates.at(-1),
        road.geometry.coordinates.at(-1),
    );
    for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        assert.equal(segment.id, 7);
        assert.equal(segment.properties.name, 'Main');
        const coords = segment.geometry.coordinates;
        const middle = coords[0].map((v, j) => (v + coords.at(-1)[j]) / 2);
        assert.equal(
            segment.properties.h3Cell,
            latLngToCell(...tileToLatLng(middle, tile), 8),
        );
        if (i)
            assert.deepEqual(
                coords[0],
                segments[i - 1].geometry.coordinates.at(-1),
            );
    }
    assert.deepEqual(road.properties, {class: 'street', name: 'Main'});
});

test('splits all transportation road classes but not rail or other layers', () => {
    const tile = {x: 512, y: 512, z: 10};
    const classes = [
        'motorway',
        'street',
        'trunk',
        'primary',
        'secondary',
        'tertiary',
        'minor',
        'service',
        'track',
        'motorway_link',
        'trunk_link',
        'primary_link',
        'secondary_link',
        'tertiary_link',
        'unclassified',
        'residential',
        'living_street',
        'road',
    ];
    const feature = (layerName, roadClass) => ({
        type: 'Feature',
        properties: {layerName, class: roadClass},
        geometry: {
            type: 'LineString',
            coordinates: [
                [0.1, 0.5],
                [0.9, 0.5],
            ],
        },
    });
    for (const roadClass of classes) {
        const segments = splitRoadSegments(
            [feature('transportation', roadClass)],
            tile,
            8,
        );
        assert.ok(segments.length > 1, roadClass);
        assert.ok(
            segments.every((segment) => segment.properties.h3Cell),
            roadClass,
        );
    }
    for (const other of [
        feature('transportation', 'rail'),
        feature('waterway', 'stream'),
    ]) {
        assert.equal(splitRoadSegments([other], tile, 8)[0], other);
    }
});

test('only private-car-accessible road lines are retained before rendering', () => {
    const feature = (properties, type = 'LineString') => ({
        type: 'Feature',
        properties: {layerName: 'transportation', ...properties},
        geometry: {
            type,
            coordinates: [
                [0, 0],
                [1, 1],
            ],
        },
    });
    const allowed = [
        feature({class: 'motorway'}),
        feature({class: 'street', subclass: 'residential'}),
        feature({class: 'service'}),
        feature({class: 'track'}),
        feature({class: 'primary', access: 'no', motorcar: 'yes'}),
    ];
    const excluded = [
        ...[
            'path',
            'footway',
            'cycleway',
            'bridleway',
            'steps',
            'pedestrian',
            'busway',
            'bus_guideway',
            'raceway',
            'rail',
            'primary_construction',
        ].map((roadClass) => feature({class: roadClass})),
        feature({class: 'street', subclass: 'footway'}),
        feature({class: 'street', access: 'private'}),
        feature({class: 'street', motor_vehicle: 'no'}),
        feature({class: 'street', motorcar: 'destination'}),
        feature({class: 'street'}, 'Point'),
        feature({class: 'street', layerName: 'waterway'}),
    ];
    assert.deepEqual(filterCarRoads([...allowed, ...excluded]), allowed);
});

test('preserves non-road features and splits each multiline part independently', () => {
    const tile = {x: 512, y: 512, z: 10};
    const point = {
        type: 'Feature',
        properties: {class: 'street'},
        geometry: {type: 'Point', coordinates: [0, 0]},
    };
    const other = {
        type: 'Feature',
        properties: {class: 'rail'},
        geometry: {
            type: 'LineString',
            coordinates: [
                [0, 0],
                [1, 1],
            ],
        },
    };
    const road = {
        type: 'Feature',
        properties: {class: 'motorway'},
        geometry: {
            type: 'MultiLineString',
            coordinates: [
                [
                    [0.1, 0.2],
                    [0.2, 0.2],
                ],
                [
                    [0.3, 0.8],
                    [0.4, 0.8],
                ],
            ],
        },
    };
    const output = splitRoadSegments([point, other, road], tile, 5);
    assert.equal(output[0], point);
    assert.equal(output[1], other);
    assert.equal(output.length, 4);
    assert.deepEqual(
        output.slice(2).map((f) => f.geometry.coordinates),
        road.geometry.coordinates,
    );
    assert.ok(output.slice(2).every((f) => f.properties.h3Cell));
});
