import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {
    displayDistance,
    distanceToKm,
    distanceUnit,
    distanceValue,
    setDistanceUnit,
} from '../src/tools/localization.ts';

test('location-based units and explicit preference', () => {
    const originalDateTimeFormat = Intl.DateTimeFormat;
    const originalStorage = globalThis.localStorage;
    const values = new Map();
    globalThis.localStorage = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
    };
    let timeZone = 'America/Toronto';
    Intl.DateTimeFormat = function () {
        return {resolvedOptions: () => ({timeZone})};
    };
    try {
        timeZone = 'Unknown';
        assert.equal(distanceUnit(), 'km');
        timeZone = 'America/Toronto';
        assert.equal(distanceUnit(), 'km');
        assert.equal(distanceToKm(12.6), 13);
        timeZone = 'America/New_York';
        assert.equal(distanceUnit(), 'mi');
        assert.equal(distanceToKm(100), 161);
        assert.equal(distanceValue(161), Math.round(161 * 0.621371 * 10) / 10);
        assert.match(displayDistance(161), / mi$/);
        timeZone = 'Europe/London';
        assert.equal(distanceUnit(), 'mi');
        setDistanceUnit('km');
        assert.equal(distanceUnit(), 'km');
        timeZone = 'America/Toronto';
        setDistanceUnit('mi');
        assert.equal(distanceUnit(), 'mi');
    } finally {
        Intl.DateTimeFormat = originalDateTimeFormat;
        globalThis.localStorage = originalStorage;
    }
});
