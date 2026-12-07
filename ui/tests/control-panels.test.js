import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {registerControlPanel} from '../src/map/control-panels.ts';

test('opening a panel closes the previously open panel', () => {
    const closed = [];
    const panels = ['menu', 'filters', 'search', 'layers'].map((name) =>
        registerControlPanel(() => closed.push(name)),
    );
    for (const panel of panels) panel.open();
    assert.deepEqual(closed, ['menu', 'filters', 'search']);
    panels[3].open();
    assert.deepEqual(closed, ['menu', 'filters', 'search']);
    panels.forEach((panel) => panel.dispose());
});

test('closing or disposing a panel clears its ownership', () => {
    let closed = 0;
    const first = registerControlPanel(() => closed++);
    const second = registerControlPanel(() => {});
    first.open();
    first.close();
    second.open();
    assert.equal(closed, 0);
    first.open();
    first.dispose();
    second.open();
    assert.equal(closed, 0);
    second.dispose();
});
