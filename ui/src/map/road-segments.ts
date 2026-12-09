import {getHexagonEdgeLengthAvg, latLngToCell} from 'h3-js';
import type {Feature, Geometry, LineString, Position} from 'geojson';

export type TileIndex = {x: number; y: number; z: number};

const roadClasses = new Set([
    'street',
    'motorway',
    'motorway_link',
    'trunk',
    'trunk_link',
    'primary',
    'primary_link',
    'secondary',
    'secondary_link',
    'tertiary',
    'tertiary_link',
    'minor',
    'unclassified',
    'residential',
    'living_street',
    'road',
    'service',
    'track',
]);

const nonCarClasses = new Set([
    'pedestrian',
    'path',
    'footway',
    'cycleway',
    'bridleway',
    'steps',
    'raceway',
    'busway',
    'bus_guideway',
]);

export function filterCarRoads(
    features: Feature<Geometry | null>[],
): Feature<Geometry | null>[] {
    return features.filter((feature) => {
        const properties = feature.properties;
        const geometry = feature.geometry;
        if (
            !geometry ||
            (geometry.type !== 'LineString' &&
                geometry.type !== 'MultiLineString') ||
            (properties?.layerName != null &&
                properties.layerName !== 'transportation') ||
            typeof properties?.class !== 'string' ||
            !roadClasses.has(properties.class) ||
            (typeof properties.subclass === 'string' &&
                (nonCarClasses.has(properties.subclass) ||
                    properties.subclass.endsWith('_construction')))
        )
            return false;
        const access =
            properties.motorcar ??
            properties.motor_vehicle ??
            properties.vehicle ??
            properties.access;
        return (
            access == null ||
            access === 'yes' ||
            access === 'permissive' ||
            access === 'designated'
        );
    });
}

export function roadLineWidth(tile: TileIndex): number {
    const width = 50;
    const [latitude] = tileToLatLng([0.5, 0.5], tile);
    const metersPerPixel =
        (40075016.68557849 * Math.cos((latitude * Math.PI) / 180)) /
        (512 * 2 ** tile.z);
    return Math.max(width, 2 * metersPerPixel);
}

export function tileToLatLng(
    position: Position,
    tile: TileIndex,
): [number, number] {
    const scale = 2 ** tile.z;
    const longitude = ((tile.x + position[0]) / scale) * 360 - 180;
    const latitude =
        (Math.atan(
            Math.sinh(Math.PI * (1 - (2 * (tile.y + position[1])) / scale)),
        ) *
            180) /
        Math.PI;
    return [latitude, ((((longitude + 180) % 360) + 360) % 360) - 180];
}

export function splitRoadSegments(
    features: Feature<Geometry | null>[],
    tile: TileIndex,
    resolution: number,
): Feature<Geometry | null>[] {
    const sampleDistance = getHexagonEdgeLengthAvg(resolution, 'm') / 4;
    const tileWidth = 40075016.68557849 / 2 ** tile.z;
    const cellAt = (point: Position) => {
        const [lat, lng] = tileToLatLng(point, tile);
        return latLngToCell(lat, lng, resolution);
    };
    const interpolate = (a: Position, b: Position, t: number): Position =>
        a.map((value, i) => value + ((b[i] ?? value) - value) * t);

    return features.flatMap((feature) => {
        const geometry = feature.geometry;
        if (
            !geometry ||
            (geometry.type !== 'LineString' &&
                geometry.type !== 'MultiLineString') ||
            (feature.properties?.layerName != null &&
                feature.properties.layerName !== 'transportation') ||
            typeof feature.properties?.class !== 'string' ||
            !roadClasses.has(feature.properties.class)
        ) {
            return [feature];
        }

        const lines =
            geometry.type === 'LineString'
                ? [geometry.coordinates]
                : geometry.coordinates;
        const result: Feature<LineString>[] = [];
        for (const line of lines) {
            if (line.length < 2) continue;
            let currentCell = cellAt(line[0]);
            let points: Position[] = [line[0]];
            const emit = () => {
                if (points.length < 2) return;
                result.push({
                    ...feature,
                    properties: {...feature.properties, h3Cell: currentCell},
                    geometry: {type: 'LineString', coordinates: points},
                });
            };
            for (let i = 1; i < line.length; i++) {
                const a = line[i - 1];
                const b = line[i];
                const steps = Math.max(
                    1,
                    Math.ceil(
                        (Math.hypot(b[0] - a[0], b[1] - a[1]) * tileWidth) /
                            sampleDistance,
                    ),
                );
                let previousT = 0;
                for (let j = 1; j <= steps; j++) {
                    const t = j / steps;
                    const nextCell = cellAt(interpolate(a, b, t));
                    if (nextCell !== currentCell) {
                        let low = previousT;
                        let high = t;
                        for (let k = 0; k < 40; k++) {
                            const mid = (low + high) / 2;
                            if (cellAt(interpolate(a, b, mid)) === currentCell)
                                low = mid;
                            else high = mid;
                        }
                        const crossing = interpolate(a, b, (low + high) / 2);
                        points.push(crossing);
                        emit();
                        points = [crossing];
                        currentCell = nextCell;
                    }
                    previousT = t;
                }
                points.push(b);
            }
            emit();
        }
        return result;
    });
}

export {splitRoadSegments as splitRoadFeatures};
