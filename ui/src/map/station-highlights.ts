import {ScatterplotLayer} from '@deck.gl/layers';
import {cellToLatLng} from 'h3-js';
import type {ReachabilityCell} from '../types/reachability';

export const stationHighlightsAsPoints = (zoom: number) => zoom > 6;

export function createStationHighlightLayer(data: ReachabilityCell[]) {
    return new ScatterplotLayer<ReachabilityCell>({
        id: 'station_highlights',
        data: data.filter((cell) => cell.min === 0),
        getPosition: (cell) => {
            const [lat, lng] = cellToLatLng(cell.cell);
            return [lng, lat];
        },
        getFillColor: [40, 200, 20],
        getRadius: 5,
        radiusUnits: 'pixels',
        pickable: false,
        parameters: {depthCompare: 'always', depthWriteEnabled: false},
    });
}
