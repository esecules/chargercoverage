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

test('station overlay actions depend on a selected cell and station availability', () => {
    const cell = latLngToCell(40, -74, 7);
    for (const [selected, available, showStations, showStationReachability] of [
        [null, false, false, false],
        [null, true, false, false],
        [{cell, own_sum: 0}, true, true, false],
        [{cell, own_sum: 1}, false, true, false],
        [{cell, own_sum: 1}, true, true, true],
    ]) {
        const options = cellMenuOptions(selected, null, false, available);
        assert.equal(options.showStations, showStations);
        assert.equal(options.showStationReachability, showStationReachability);
        assert.equal(options.removeSearchPin, false);
    }
});
