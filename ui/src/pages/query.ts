import '../faro';
import {Deck} from '@deck.gl/core';
import {H3HexagonLayer} from '@deck.gl/geo-layers';
import {BasemapLayer} from '@deck.gl-community/basemap-layers';
import {mountPageNav} from '../nav/page-nav';
import {mountMapAttribution} from '../map/attribution';

// Debug page: only included in the export when debug is enabled.
type Row = {h3: string; weight: number};

mountPageNav();
mountMapAttribution(document.body);
const panel = document.createElement('div');
panel.style.cssText =
    'position:absolute;top:16px;left:76px;z-index:10;background:#fff;padding:8px;width:420px;font:13px sans-serif';
const textarea = document.createElement('textarea');
textarea.rows = 6;
textarea.style.cssText =
    'width:100%;box-sizing:border-box;font-family:monospace';
const placeholder = 'SELECT h3, count(*) as weight FROM STATION GROUP BY h3;';
textarea.value =
    new URLSearchParams(window.location.search).get('q') ?? placeholder;
const button = document.createElement('button');
button.textContent = 'Run';
const status = document.createElement('span');
status.style.marginLeft = '8px';
panel.append(textarea, button, status);
document.body.append(panel);

const deck = new Deck({
    initialViewState: {
        latitude: 42.8,
        longitude: -96.45,
        zoom: 3,
        bearing: 0,
        pitch: 0,
    },
    controller: {dragRotate: false},
    getTooltip: (info) =>
        info.object ? `${info.object.h3}\nweight: ${info.object.weight}` : null,
    layers: [],
});

const basemap = new BasemapLayer({
    id: 'basemap',
    style: 'https://styles.maptoolkit.org/street.json',
    mode: 'map',
});

const run = async () => {
    status.textContent = 'Running...';
    try {
        const response = await fetch('/data/api/v1/debug/query', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({query: textarea.value}),
        });
        if (!response.ok) throw new Error(await response.text());
        const rows: Row[] = await response.json();
        const max = Math.max(...rows.map((r) => Number(r.weight)), 1);
        status.textContent = `${rows.length} rows`;
        deck.setProps({
            layers: [
                basemap,
                new H3HexagonLayer<Row>({
                    id: 'query-h3',
                    data: rows,
                    pickable: true,
                    extruded: false,
                    getHexagon: (d) => d.h3,
                    getFillColor: (d) => {
                        const t = Math.min(Number(d.weight) / max, 1);
                        return [255 * t, 60, 255 * (1 - t), 180];
                    },
                }),
            ],
        });
    } catch (e) {
        status.textContent = `Error: ${(e as Error).message}`;
    }
};
button.addEventListener('click', run);
