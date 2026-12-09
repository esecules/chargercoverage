import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {cellToLatLng, latLngToCell} from 'h3-js';
import {
    createStationHighlightLayer,
    stationHighlightsAsPoints,
} from '../src/map/station-highlights.ts';

test('station highlights switch to points only above zoom 8', () => {
    assert.equal(stationHighlightsAsPoints(7.99), false);
    assert.equal(stationHighlightsAsPoints(8), false);
    assert.equal(stationHighlightsAsPoints(8.01), true);
});

test('station highlight points use the centers of highlighted cells', () => {
    const cell = latLngToCell(40, -74, 7);
    const station = {cell, min: 0};
    const layer = createStationHighlightLayer([station, {cell, min: 100}]);
    assert.deepEqual(layer.props.data, [station]);
    const [lat, lng] = cellToLatLng(cell);
    assert.deepEqual(layer.props.getPosition(station), [lng, lat]);
    assert.equal(layer.props.pickable, false);
});
