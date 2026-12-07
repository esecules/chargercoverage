import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {latLngToCell} from 'h3-js';
import {cellMenuOptions} from '../src/map/cell-menu.ts';

test('menu options reflect chargers and search pin in the selected region', () => {
    const cell = latLngToCell(40, -74, 7);
    const empty = {cell, own_sum: 0, min: 0, sum: 3};
    const occupied = {...empty, own_sum: 2, min: 10};
    assert.deepEqual(cellMenuOptions(empty, [-74, 40], false, true), {
        showStations: true,
        showStationReachability: false,
        removeSearchPin: true,
    });
    assert.deepEqual(cellMenuOptions(occupied, [-75, 40], true, true), {
        showStations: true,
        showStationReachability: true,
        removeSearchPin: false,
    });
    assert.equal(
        cellMenuOptions(occupied, null, false, false).showStationReachability,
        false,
    );
    assert.equal(
        cellMenuOptions(null, [-74, 40], true, true).removeSearchPin,
        true,
    );
    assert.equal(
        cellMenuOptions(null, [-74, 40], false, true).removeSearchPin,
        false,
    );
    assert.equal(
        cellMenuOptions(null, [-74, 40], false, true, cell).removeSearchPin,
        true,
    );
    assert.equal(
        cellMenuOptions(null, [-75, 40], true, true, cell).removeSearchPin,
        false,
    );
});
