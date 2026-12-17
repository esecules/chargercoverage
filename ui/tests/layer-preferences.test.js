import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {
    readLayerPreferences,
    saveLayerPreference,
} from '../src/map/layer-preferences.ts';
import {createBasemapSelect} from '../src/map/basemap-select.ts';
import {createDataLayerSelect} from '../src/map/data-layer-select.ts';

test('layer preferences default, restore cookies, and allow links to override them', () => {
    assert.deepEqual(readLayerPreferences('', ''), {
        basemap: 'street',
        area: true,
        roads: true,
        highlightStations: true,
    });
    const cookies =
        'basemap=dark; area=false; roads=false; highlightStations=false';
    assert.deepEqual(readLayerPreferences('', cookies), {
        basemap: 'dark',
        area: false,
        roads: false,
        highlightStations: false,
    });
    assert.deepEqual(
        readLayerPreferences(
            '?area=false&roads=true&highlightStations=true',
            cookies,
        ),
        {basemap: 'dark', area: false, roads: true, highlightStations: true},
    );
    assert.deepEqual(readLayerPreferences('?basemap=dark', 'basemap=light'), {
        basemap: 'dark',
        area: true,
        roads: true,
        highlightStations: true,
    });
    assert.equal(
        readLayerPreferences('?basemap=invalid', '').basemap,
        'street',
    );
});

test('layer preferences are saved in a persistent site-wide cookie', () => {
    const originalDocument = globalThis.document;
    globalThis.document = {};
    try {
        saveLayerPreference('basemap', 'dark');
        assert.equal(
            document.cookie,
            'basemap=dark; Path=/; Max-Age=31536000; SameSite=Lax',
        );
        saveLayerPreference('highlightStations', 'false');
        assert.equal(
            document.cookie,
            'highlightStations=false; Path=/; Max-Age=31536000; SameSite=Lax',
        );
    } finally {
        globalThis.document = originalDocument;
    }
});

test('pickers reflect restored preferences', () => {
    const originalDocument = globalThis.document;
    class Element extends EventTarget {
        children = [];
        append(...children) {
            this.children.push(...children);
        }
    }
    globalThis.document = {createElement: () => new Element()};
    try {
        const basemap = createBasemapSelect(() => {}, 'dark');
        assert.deepEqual(
            basemap.children[1].children.map(
                (choice) => choice.children[0].checked,
            ),
            [false, true, false],
        );
        const layers = createDataLayerSelect(() => {}, {
            area: false,
            roads: true,
        });
        assert.deepEqual(
            layers.children[1].children.map(
                (choice) => choice.children[0].checked,
            ),
            [false, true],
        );
    } finally {
        globalThis.document = originalDocument;
    }
});
