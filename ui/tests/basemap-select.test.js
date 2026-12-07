import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {createBasemapSelect} from '../src/map/basemap-select.ts';

test('basemap selector defaults to dark and reports each selection', () => {
    const originalDocument = globalThis.document;
    class Element extends EventTarget {
        constructor() {
            super();
            this.children = [];
        }
        setAttribute(name, value) {
            this[name] = value;
        }
        append(...children) {
            this.children.push(...children);
        }
    }
    globalThis.document = {createElement: () => new Element()};
    try {
        const changes = [];
        const picker = createBasemapSelect((style) => changes.push(style));
        assert.equal(picker.children[0].textContent, 'Base map');
        const choices = picker.children[1].children;
        assert.deepEqual(
            choices.map((choice) => [
                choice.children[0].value,
                choice.children[0].checked,
                choice.children[1].src,
                choice.children[2].textContent,
            ]),
            [
                ['dark', true, '/img/dark.webp', 'Dark'],
                ['light', false, '/img/light.webp', 'Light'],
                ['street', false, '/img/street.webp', 'Street'],
            ],
        );
        for (const index of [1, 2, 0]) {
            const input = choices[index].children[0];
            input.checked = true;
            input.dispatchEvent(new Event('change'));
        }
        assert.deepEqual(changes, ['light', 'street', 'dark']);
    } finally {
        globalThis.document = originalDocument;
    }
});
