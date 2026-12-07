import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {mountReachabilityTools} from '../src/tools/reachability-tools.ts';
import {setDistanceUnit, distanceValue} from '../src/tools/localization.ts';

class Element extends EventTarget {
    constructor(tagName) {
        super();
        this.tagName = tagName;
        this.children = [];
        this.classList = {add() {}};
        this.value = '';
    }
    setAttribute(name, value) {
        if (name === 'aria-label') this.attributesLabel = value;
    }
    append(...children) {
        this.children.push(...children);
    }
    replaceChildren(...children) {
        this.children = children;
    }
    contains(target) {
        return (
            this === target ||
            this.children.some((child) => child.contains(target))
        );
    }
    find(predicate) {
        if (predicate(this)) return this;
        for (const child of this.children) {
            const result = child.find(predicate);
            if (result) return result;
        }
    }
}

test('filter switch updates units without closing or applying pending changes', () => {
    const oldDocument = globalThis.document;
    const oldWindow = globalThis.window;
    const oldStorage = globalThis.localStorage;
    const oldFetch = globalThis.fetch;
    const values = new Map();
    globalThis.localStorage = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
    };
    const document = new EventTarget();
    document.createElement = (tag) => new Element(tag);
    document.createElementNS = (_, tag) => new Element(tag);
    document.body = new Element('body');
    globalThis.document = document;
    globalThis.fetch = async () => ({ok: true, json: async () => []});
    let reloads = 0;
    globalThis.window = {location: {reload: () => reloads++}};
    try {
        setDistanceUnit('km');
        const changes = [];
        const root = mountReachabilityTools({
            initialRangeKm: 500,
            onRadiusChange: (value) => changes.push(value),
            onIdealRangeChange() {},
            onMaxDomainChange() {},
            onMinimumFiltersChange() {},
            onIncludeFerriesChange() {},
            onNetworksChange() {},
        });
        const unit = root.find(
            (element) => element.attributesLabel === 'Use miles',
        );
        const toggle = root.find((element) => element.tagName === 'button');
        const menu = root.find(
            (element) => element.id === 'reachability-filter-menu',
        );
        toggle.dispatchEvent(new Event('click'));
        assert.equal(unit.checked, false);
        const range = root.find(
            (element) => element.id === 'reachability-max-range',
        );
        range.value = '600';
        range.dispatchEvent(new Event('change'));
        unit.checked = true;
        unit.dispatchEvent(new Event('change'));
        assert.equal(values.get('distance-unit'), 'mi');
        assert.deepEqual(changes, [500]);
        assert.equal(range.value, String(distanceValue(600)));
        assert.equal(menu.hidden, false);
        assert.equal(reloads, 0);
        unit.checked = false;
        unit.dispatchEvent(new Event('change'));
        assert.equal(values.get('distance-unit'), 'km');
        assert.equal(range.value, '600');
        assert.equal(menu.hidden, false);
        assert.equal(reloads, 0);
        toggle.dispatchEvent(new Event('click'));
        assert.deepEqual(changes, [500, 600]);
    } finally {
        setDistanceUnit('km');
        globalThis.document = oldDocument;
        globalThis.window = oldWindow;
        globalThis.localStorage = oldStorage;
        globalThis.fetch = oldFetch;
    }
});

test('mile inputs convert to integer kilometres and invalid input restores the display', () => {
    const oldDocument = globalThis.document;
    const oldFetch = globalThis.fetch;
    const document = new EventTarget();
    document.createElement = (tag) => new Element(tag);
    document.createElementNS = (_, tag) => new Element(tag);
    document.body = new Element('body');
    globalThis.document = document;
    globalThis.fetch = async () => ({ok: true, json: async () => []});
    setDistanceUnit('mi');
    try {
        const changes = [];
        const root = mountReachabilityTools({
            initialRangeKm: 500,
            initialIdealRangeKm: 200,
            onRadiusChange: (value) => changes.push(value),
            onIdealRangeChange() {},
            onMaxDomainChange() {},
            onMinimumFiltersChange() {},
            onIncludeFerriesChange() {},
            onNetworksChange() {},
        });
        const range = root.find(
            (element) => element.id === 'reachability-max-range',
        );
        const apply = root.find((element) => element.textContent === 'Apply');
        assert.equal(Number(range.value), distanceValue(500));
        range.value = '300';
        range.dispatchEvent(new Event('change'));
        apply.dispatchEvent(new Event('click'));
        assert.deepEqual(changes, [500, 483]);
        range.value = '';
        range.dispatchEvent(new Event('blur'));
        assert.equal(Number(range.value), distanceValue(483));
    } finally {
        setDistanceUnit('km');
        globalThis.document = oldDocument;
        globalThis.fetch = oldFetch;
    }
});

test('range changes scale the ideal range, but ideal edits do not change the range', async () => {
    const oldDocument = globalThis.document;
    const oldFetch = globalThis.fetch;
    const document = new EventTarget();
    document.createElement = (tag) => new Element(tag);
    document.createElementNS = (_, tag) => new Element(tag);
    document.body = new Element('body');
    globalThis.document = document;
    globalThis.fetch = async () => ({ok: true, json: async () => []});
    try {
        const radiusChanges = [];
        const idealChanges = [];
        const root = mountReachabilityTools({
            initialRangeKm: 500,
            initialIdealRangeKm: 200,
            onRadiusChange: (value) => radiusChanges.push(value),
            onIdealRangeChange: (value) => idealChanges.push(value),
            onMaxDomainChange() {},
            onMinimumFiltersChange() {},
            onIncludeFerriesChange() {},
            onNetworksChange() {},
        });
        const range = root.find(
            (element) => element.id === 'reachability-max-range',
        );
        const ideal = root.find(
            (element) => element.id === 'reachability-ideal-range',
        );
        const rangeSlider = root.find(
            (element) =>
                element.tagName === 'input' &&
                element.attributesLabel === 'Max range slider',
        );
        const idealSlider = root.find(
            (element) =>
                element.tagName === 'input' &&
                element.attributesLabel === 'Ideal range slider',
        );
        const apply = root.find((element) => element.textContent === 'Apply');

        range.value = '600';
        range.dispatchEvent(new Event('change'));
        assert.equal(ideal.value, '240');
        assert.equal(ideal.max, '300');
        assert.equal(idealSlider.max, '1000');
        assert.equal(idealSlider.value, '240');
        apply.dispatchEvent(new Event('click'));
        assert.deepEqual(radiusChanges, [500, 600]);
        assert.deepEqual(idealChanges, [200, 240]);

        ideal.value = '300';
        ideal.dispatchEvent(new Event('change'));
        ideal.dispatchEvent(new Event('blur'));
        apply.dispatchEvent(new Event('click'));
        assert.equal(range.value, '600');
        assert.deepEqual(radiusChanges, [500, 600]);
        assert.deepEqual(idealChanges, [200, 240, 300]);

        range.value = '400';
        range.dispatchEvent(new Event('change'));
        range.dispatchEvent(new Event('blur'));
        apply.dispatchEvent(new Event('click'));
        assert.equal(ideal.value, '200');
        assert.deepEqual(idealChanges, [200, 240, 300, 200]);

        rangeSlider.value = '500';
        rangeSlider.dispatchEvent(new Event('input'));
        apply.dispatchEvent(new Event('click'));
        assert.equal(range.value, '500');
        assert.equal(ideal.value, '250');
        assert.equal(idealSlider.value, '250');
        assert.deepEqual(idealChanges, [200, 240, 300, 200, 250]);
    } finally {
        globalThis.document = oldDocument;
        globalThis.fetch = oldFetch;
    }
});

test('ideal distance is capped at integer half of the current range', async () => {
    const oldDocument = globalThis.document;
    const oldFetch = globalThis.fetch;
    const document = new EventTarget();
    document.createElement = (tag) => new Element(tag);
    document.createElementNS = (_, tag) => new Element(tag);
    document.body = new Element('body');
    globalThis.document = document;
    globalThis.fetch = async () => ({ok: true, json: async () => []});
    try {
        const idealChanges = [];
        const root = mountReachabilityTools({
            initialRangeKm: 101,
            initialIdealRangeKm: 90,
            onRadiusChange() {},
            onIdealRangeChange: (value) => idealChanges.push(value),
            onMaxDomainChange() {},
            onMinimumFiltersChange() {},
            onIncludeFerriesChange() {},
            onNetworksChange() {},
        });
        const range = root.find(
            (element) => element.id === 'reachability-max-range',
        );
        const ideal = root.find(
            (element) => element.id === 'reachability-ideal-range',
        );
        const slider = root.find(
            (element) => element.attributesLabel === 'Ideal range slider',
        );
        const apply = root.find((element) => element.textContent === 'Apply');
        assert.equal(ideal.value, '50');
        assert.equal(ideal.max, '50');
        assert.equal(slider.max, '1000');
        assert.deepEqual(idealChanges, [50]);

        slider.value = '30';
        slider.dispatchEvent(new Event('input'));
        slider.value = '80';
        slider.dispatchEvent(new Event('input'));
        assert.equal(slider.value, '30');
        assert.equal(ideal.value, '30');
        apply.dispatchEvent(new Event('click'));
        assert.equal(idealChanges.at(-1), 30);

        ideal.value = '999';
        ideal.dispatchEvent(new Event('change'));
        assert.equal(ideal.value, '50');
        assert.equal(slider.value, '50');
        assert.equal(range.value, '101');

        range.value = '3';
        range.dispatchEvent(new Event('change'));
        apply.dispatchEvent(new Event('click'));
        assert.equal(ideal.value, '1');
        assert.equal(ideal.max, '1');
        assert.equal(slider.max, '1000');
        assert.equal(idealChanges.at(-1), 1);

        range.value = '1';
        range.dispatchEvent(new Event('change'));
        apply.dispatchEvent(new Event('click'));
        assert.equal(ideal.value, '0');
        assert.equal(ideal.max, '0');
        assert.equal(slider.max, '1000');
        assert.equal(idealChanges.at(-1), 0);
    } finally {
        globalThis.document = oldDocument;
        globalThis.fetch = oldFetch;
    }
});
