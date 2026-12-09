import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {bindLayerPickerDismissal} from '../src/map/layer-picker-dismissal.ts';

test('layer picker dismisses outside and on Escape but not on inside clicks', () => {
    const document = new EventTarget();
    const root = {};
    const inside = {};
    let open = true;
    let focused = 0;
    bindLayerPickerDismissal(
        document,
        {contains: (target) => target === inside || target === root},
        () => open,
        () => {
            open = false;
        },
        () => focused++,
    );
    const pointer = (target) => {
        const event = new Event('pointerdown');
        Object.defineProperty(event, 'target', {value: target});
        document.dispatchEvent(event);
    };
    pointer(inside);
    assert.equal(open, true);
    pointer({});
    assert.equal(open, false);
    assert.equal(focused, 0);
    open = true;
    const escape = new Event('keydown');
    Object.defineProperty(escape, 'key', {value: 'Escape'});
    document.dispatchEvent(escape);
    assert.equal(open, false);
    assert.equal(focused, 1);
});
