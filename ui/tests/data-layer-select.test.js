import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {createDataLayerSelect} from '../src/map/data-layer-select.ts';

test('data layer images toggle independently', () => {
    const originalDocument = globalThis.document;
    class Element extends EventTarget {
        constructor() {
            super();
            this.children = [];
        }
        append(...children) {
            this.children.push(...children);
        }
    }
    globalThis.document = {createElement: () => new Element()};
    try {
        const changes = [];
        const picker = createDataLayerSelect((choice, checked) =>
            changes.push([choice, checked]),
        );
        const choices = picker.children[1].children;
        assert.deepEqual(
            choices.map(({children: [input, image, text]}) => [
                input.type,
                input.value,
                input.checked,
                image.src,
                text.textContent,
            ]),
            [
                ['checkbox', 'area', true, '/img/area_example.png', 'Area'],
                ['checkbox', 'roads', false, '/img/roads_example.png', 'Roads'],
            ],
        );
        const area = choices[0].children[0];
        const roads = choices[1].children[0];
        roads.checked = true;
        roads.dispatchEvent(new Event('change'));
        assert.equal(area.checked, true);
        area.checked = false;
        area.dispatchEvent(new Event('change'));
        roads.checked = false;
        roads.dispatchEvent(new Event('change'));
        assert.deepEqual(changes, [
            ['roads', true],
            ['area', false],
            ['roads', false],
        ]);
    } finally {
        globalThis.document = originalDocument;
    }
});
