import '../faro';
import {Deck} from '@deck.gl/core';
import {H3HexagonLayer} from '@deck.gl/geo-layers';
import {BasemapLayer} from '@deck.gl-community/basemap-layers';
import {latLngToCell} from 'h3-js';
import {mountPageNav} from '../nav/page-nav';
import {mountMapAttribution} from '../map/attribution';
import {
    displayDistance,
    distanceToKm,
    distanceUnit,
    distanceValue,
} from '../tools/localization';

const H3_RESOLUTION = 5;
type Row = {h3: string; distance: number};

const params = new URLSearchParams(window.location.search);
mountPageNav();
mountMapAttribution(document.body);
const panel = document.createElement('div');
panel.style.cssText =
    'position:absolute;top:16px;left:76px;z-index:10;background:#fff;padding:8px;width:320px;font:13px sans-serif';
const status = document.createElement('div');
status.textContent = 'Click the map to choose a starting point';
const limit = document.createElement('input');
limit.type = 'number';
limit.step = 'any';
limit.min = '0';
const initialLimit = Number(params.get('distance_limit_km') ?? '1000');
limit.value = String(
    distanceValue(
        Number.isFinite(initialLimit) && initialLimit > 0 ? initialLimit : 1000,
    ),
);
panel.append(`Distance limit (${distanceUnit()}): `, limit, status);
document.body.append(panel);

const basemap = new BasemapLayer({
    id: 'basemap',
    style: 'https://styles.maptoolkit.org/street.json',
    mode: 'map',
});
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
        info.object ? displayDistance(info.object.distance / 1000) : null,
    layers: [basemap],
    onClick: (info) => {
        if (info.coordinate) void run(info.coordinate[1], info.coordinate[0]);
    },
});

const run = async (lat: number, lng: number) => {
    status.textContent = 'Loading...';
    try {
        const enteredLimit = Number(limit.value);
        if (
            limit.value.trim() === '' ||
            !Number.isFinite(enteredLimit) ||
            enteredLimit <= 0
        ) {
            throw new Error('Enter a positive distance limit');
        }
        const q = new URLSearchParams({
            point: `${lat},${lng}`,
            distance_limit: String(
                Math.max(1, distanceToKm(enteredLimit)) * 1000,
            ),
        });
        const response = await fetch(`/data/api/v1/spt?${q}`);
        if (!response.ok) throw new Error(await response.text());
        const lines = (await response.text()).trim().split('\n').slice(1);
        const cells = new Map<string, number>();
        for (const line of lines) {
            const [lon, la, dist] = line.split(',').map(Number);
            if (![lon, la, dist].every(Number.isFinite)) continue;
            const cell = latLngToCell(la, lon, H3_RESOLUTION);
            const prev = cells.get(cell);
            if (prev === undefined || dist < prev) cells.set(cell, dist);
        }
        const rows: Row[] = [...cells].map(([h3, distance]) => ({
            h3,
            distance,
        }));
        const max = Math.max(...rows.map((r) => r.distance), 1);
        status.textContent = `${rows.length} cells`;
        deck.setProps({
            layers: [
                basemap,
                new H3HexagonLayer<Row>({
                    id: 'spt-h3',
                    data: rows,
                    pickable: true,
                    extruded: false,
                    getHexagon: (d) => d.h3,
                    getFillColor: (d) => {
                        const t = Math.min(d.distance / max, 1);
                        return [255 * t, 60, 255 * (1 - t), 180];
                    },
                }),
            ],
        });
    } catch (e) {
        status.textContent = `Error: ${(e as Error).message}`;
    }
};
