import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {latLngToCell} from 'h3-js';
import {createStationLayers} from '../src/map/render-map.ts';

test('station arcs and pins use distance to the target', () => {
    const target = latLngToCell(40, -100, 7);
    const data = [0, 24000, 25000, 50000, NaN].map((min, index) => ({
        station_cell: latLngToCell(40.1 + index * 0.1, -100, 7),
        count: 1,
        min,
    }));
    const drawnColors = [];
    const context = {
        beginPath() {},
        moveTo() {},
        bezierCurveTo() {},
        closePath() {},
        fill() {
            drawnColors.push(this.fillStyle);
        },
        stroke() {},
        arc() {},
    };
    const oldDocument = globalThis.document;
    globalThis.document = {
        createElement: () => ({
            getContext: () => context,
            toDataURL: () => `data:${drawnColors.at(-2)}`,
        }),
    };
    try {
        const [arcs, pins] = createStationLayers(data, target, 100, 25);
        const colors = arcs.props.data.map((station) =>
            arcs.props.getSourceColor(station),
        );
        assert.notDeepEqual(colors[0], colors[1]);
        assert.notDeepEqual(colors[0].slice(0, 3), [40, 200, 20]);
        assert.deepEqual(colors[2], [247, 236, 60]);
        assert.deepEqual(colors[3], [247, 79, 60]);
        assert.deepEqual(colors[4], [204, 204, 204]);
        for (const [index, station] of arcs.props.data.entries()) {
            assert.deepEqual(arcs.props.getTargetColor(station), colors[index]);
            assert.equal(
                pins.props.getIcon(station).url,
                `data:rgb(${colors[index].slice(0, 3).join(',')})`,
            );
        }
        assert.deepEqual(arcs.props.updateTriggers.getSourceColor, [100, 25]);
        assert.deepEqual(arcs.props.updateTriggers.getTargetColor, [100, 25]);
        assert.deepEqual(pins.props.updateTriggers.getIcon, [100, 25]);
        assert.deepEqual(createStationLayers(data, null, 100, 25), []);
        const [changed] = createStationLayers(data, target, 100, 5);
        assert.deepEqual(
            changed.props.getSourceColor(changed.props.data[1]),
            [247, 236, 60],
        );
    } finally {
        globalThis.document = oldDocument;
    }
});
