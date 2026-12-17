import {
    type Color,
    Deck,
    MapView,
    type PickingInfo,
    WebMercatorViewport,
} from '@deck.gl/core';
import {H3HexagonLayer, MVTLayer} from '@deck.gl/geo-layers';
import {ArcLayer, IconLayer} from '@deck.gl/layers';
import {BasemapLayer} from '@deck.gl-community/basemap-layers';
import {colorContinuous} from '@deck.gl/carto';
import {cellToLatLng, getResolution, latLngToCell} from 'h3-js';
import type {ReachabilityCell} from '../types/reachability';
import type {StationDensityCell} from '../types/stations';
import {createGeocodingSearch, type GeocodingResult} from './geocoding-search';
import {registerControlPanel} from './control-panels';
import {mapFooter} from '../nav/map-footer';
import {mountMapAttribution} from './attribution';
import {displayDistance} from '../tools/localization';
import {createBasemapSelect} from './basemap-select';
import {createDataLayerSelect} from './data-layer-select';
import {readLayerPreferences, saveLayerPreference} from './layer-preferences';
import {bindLayerPickerDismissal} from './layer-picker-dismissal';
import {cellMenuOptions} from './cell-menu';
import type {Feature, Geometry} from 'geojson';
import {
    filterCarRoads,
    roadLineWidth,
    splitRoadFeatures,
} from './road-segments';

const INITIAL_VIEW_STATE = {
    latitude: 42.8,
    longitude: -96.45,
    zoom: 4,
    bearing: 0,
    pitch: 0,
};
const SEARCH_MAX_ZOOM = 8;

type MapMode = 'reachability' | 'stations';
type ReachabilityColorBy = 'sum_return' | 'min';

const RED: Color = [247, 79, 60];
const YELLOW: Color = [247, 236, 60];

const GREEN_SCALE = 'Emrld';

function createReachabilityLayer(
    data: string,
    maxDomain: number,
    radiusKm: number,
    idealRangeKm: number,
    colorBy: ReachabilityColorBy,
    highlightStations: boolean,
    onDataLoad: (data: ReachabilityCell[]) => void,
    onError: (error: Error) => void,
) {
    const colorScaleGreen = colorContinuous<ReachabilityCell>({
        attr: (d: ReachabilityCell) => {
            if (d.sum_return > maxDomain) {
                return maxDomain;
            } else {
                return d.sum_return;
            }
        },
        domain: [0, maxDomain],
        colors: GREEN_SCALE,
        nullColor: [204, 204, 204],
    });
    const minDistanceDomain = radiusKm * 1000;
    const minDistanceAttr = (d: ReachabilityCell) =>
        Math.min(d.min, minDistanceDomain);
    const minDistanceColorScaleGreen = colorContinuous<ReachabilityCell>({
        attr: minDistanceAttr,
        domain: [minDistanceDomain, 0],
        colors: GREEN_SCALE,
        nullColor: [204, 204, 204],
    });
    return new H3HexagonLayer<ReachabilityCell>({
        id: 'reachability_h3',
        data,
        onDataLoad: (loaded) => onDataLoad(loaded as ReachabilityCell[]),
        onError,
        getHexagon: (d: ReachabilityCell) => d.cell,
        getElevation: (d) => {
            if (highlightStations && d.min === 0) {
                return d.own_sum * 1000;
            } else return 0;
        },
        getFillColor: (d, info) => {
            let returnColor: Color = [204, 204, 204];
            const closeThresholdM = idealRangeKm * 1000;
            const midThresholdM = radiusKm * 1000 * 0.5;
            if (d.sum > 0) {
                if (d.min < closeThresholdM) {
                    returnColor =
                        colorBy === 'min'
                            ? minDistanceColorScaleGreen(d, info)
                            : colorScaleGreen(d, info);
                } else if (d.min < midThresholdM) {
                    returnColor = YELLOW;
                } else {
                    returnColor = RED;
                }
            }
            if (highlightStations && d.min === 0) {
                returnColor = [40, 200, 20];
            }
            return returnColor;
        },
        updateTriggers: {
            getFillColor: [
                maxDomain,
                radiusKm,
                idealRangeKm,
                colorBy,
                highlightStations,
            ],
            getElevation: [highlightStations],
        },
        pickable: true,
        opacity: 0.35,
        visible: true,
    });
}

const pinIconUrls = new Map<string, string>();

function createPinIconUrl(color: Color = [37, 99, 235]) {
    const key = color.slice(0, 3).join(',');
    const cached = pinIconUrls.get(key);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 72;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to create target pin icon');

    context.beginPath();
    context.moveTo(24, 2);
    context.bezierCurveTo(11.8, 2, 2, 11.8, 2, 24);
    context.bezierCurveTo(2, 39, 24, 70, 24, 70);
    context.bezierCurveTo(24, 70, 46, 39, 46, 24);
    context.bezierCurveTo(46, 11.8, 36.2, 2, 24, 2);
    context.closePath();
    context.fillStyle = `rgb(${key})`;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = '#fff';
    context.stroke();

    context.beginPath();
    context.arc(24, 24, 7, 0, Math.PI * 2);
    context.fillStyle = '#fff';
    context.fill();

    const url = canvas.toDataURL('image/png');
    pinIconUrls.set(key, url);
    return url;
}

function createStationDensityLayer(
    data: string,
    radiusKm: number,
    idealRangeKm: number,
    onDataLoad: (data: StationDensityCell[]) => void,
    onError: (error: Error) => void,
) {
    const maxDomain = 20;
    const colorScaleGreen = colorContinuous<StationDensityCell>({
        attr: (d: StationDensityCell) => {
            if (d.count > maxDomain) {
                return maxDomain;
            } else {
                return d.count;
            }
        },
        domain: [0, maxDomain],
        colors: GREEN_SCALE,
        nullColor: [204, 204, 204],
    });
    const colorScaleRed = colorContinuous<StationDensityCell>({
        attr: (d: StationDensityCell) => {
            if (d.count > maxDomain) {
                return maxDomain;
            } else {
                return d.count;
            }
        },
        domain: [0, maxDomain],
        colors: 'Peach',
        nullColor: [204, 204, 204],
    });
    const colorScalePurple = colorContinuous<StationDensityCell>({
        attr: (d: StationDensityCell) => {
            if (d.count > maxDomain) {
                return maxDomain;
            } else {
                return d.count;
            }
        },
        domain: [0, maxDomain],
        colors: 'Purp',
        nullColor: [204, 204, 204],
    });
    const closeThresholdM = idealRangeKm * 1000;
    const midThresholdM = radiusKm * 1000 * 0.5;
    return new H3HexagonLayer<StationDensityCell>({
        id: 'station_density_h3',
        data,
        onDataLoad: (loaded) => onDataLoad(loaded as StationDensityCell[]),
        onError,
        getHexagon: (d: StationDensityCell) => d.station_cell,
        getFillColor: (d, info) => {
            if (d.count > 0) {
                if (d.min < closeThresholdM) {
                    return colorScaleGreen(d, info);
                }
                if (d.min < midThresholdM) {
                    return colorScalePurple(d, info);
                }
                return colorScaleRed(d, info);
            } else {
                return [204, 204, 204];
            }
        },
        updateTriggers: {
            getFillColor: [radiusKm, idealRangeKm],
        },
        pickable: true,
        opacity: 0.35,
        visible: true,
    });
}

function createTargetPinLayer(targetCell: string | null) {
    if (!targetCell) return null;
    const [lat, lng] = cellToLatLng(targetCell);
    return new IconLayer({
        id: 'target_cell_pin',
        data: [{position: [lng, lat]}],
        getIcon: () => ({
            url: createPinIconUrl(),
            width: 48,
            height: 72,
            anchorY: 72,
        }),
        getPosition: (d: {position: [number, number]}) => d.position,
        getSize: 36,
        sizeUnits: 'pixels',
        pickable: false,
    });
}

export function createStationLayers(
    data: StationDensityCell[],
    targetCell: string | null,
    radiusKm: number | null,
    idealRangeKm: number | null,
) {
    if (!targetCell) return [];
    const [targetLat, targetLng] = cellToLatLng(targetCell);
    const minDistanceDomain = (radiusKm ?? 0) * 1000;
    const green = colorContinuous<StationDensityCell>({
        attr: (d) => Math.min(d.min, minDistanceDomain),
        domain: [minDistanceDomain, 0],
        colors: GREEN_SCALE,
        nullColor: [204, 204, 204],
    });
    const stations = data
        .filter((cell) => cell.count > 0)
        .map((cell) => {
            const [lat, lng] = cellToLatLng(cell.station_cell);
            return {...cell, position: [lng, lat] as [number, number]};
        });
    const stationColor = (station: StationDensityCell): Color => {
        if (
            radiusKm == null ||
            idealRangeKm == null ||
            !Number.isFinite(station.min) ||
            station.min < 0
        ) {
            return [204, 204, 204];
        }
        if (station.min < idealRangeKm * 1000) {
            const result = green(station, {
                index: 0,
                data: [],
                target: [],
            } as never);
            return [result[0], result[1], result[2], result[3] ?? 255];
        }
        return station.min < radiusKm * 500 ? YELLOW : RED;
    };
    return [
        new ArcLayer({
            id: 'station_arcs',
            data: stations,
            getSourcePosition: (d) => d.position,
            getTargetPosition: () => [targetLng, targetLat],
            getSourceColor: stationColor,
            getTargetColor: stationColor,
            updateTriggers: {
                getSourceColor: [radiusKm, idealRangeKm],
                getTargetColor: [radiusKm, idealRangeKm],
            },
            getWidth: 2,
            widthUnits: 'pixels',
            greatCircle: true,
            parameters: {depthCompare: 'always', depthWriteEnabled: false},
        }),
        new IconLayer({
            id: 'station_pins',
            data: stations,
            getIcon: (d) => ({
                url: createPinIconUrl(stationColor(d)),
                width: 48,
                height: 72,
                anchorY: 72,
            }),
            getPosition: (d) => d.position,
            getSize: 30,
            sizeUnits: 'pixels',
            pickable: true,
            updateTriggers: {getIcon: [radiusKm, idealRangeKm]},
            parameters: {depthCompare: 'always', depthWriteEnabled: false},
        }),
    ];
}

function createSearchPinLayer(position: [number, number] | null) {
    if (!position) return null;
    return new IconLayer({
        id: 'search_pin',
        data: [{position}],
        getIcon: () => ({
            url: createPinIconUrl(),
            width: 48,
            height: 72,
            anchorY: 72,
        }),
        getPosition: (d: {position: [number, number]}) => d.position,
        getSize: 36,
        sizeUnits: 'pixels',
        parameters: {depthCompare: 'always', depthWriteEnabled: false},
        pickable: true,
    });
}

function baseMapLayer(style: string) {
    const basemapLayer = new BasemapLayer({
        id: 'basemap',
        style: `https://styles.maptoolkit.org/${style}.json`,
        mode: 'map',
    });
    return basemapLayer;
}

function isReachabilityCell(
    object: ReachabilityCell | StationDensityCell,
): object is ReachabilityCell {
    return 'cell' in object && 'sum_return' in object;
}

function h3HexLayer(
    nextDataFile: string | null,
    mode: 'reachability' | 'stations',
    currentRadiusKm: number | null,
    currentIdealRangeKm: number | null,
    onDataLoad: (data: (ReachabilityCell | StationDensityCell)[]) => void,
    handleLoadError: (error: Error) => void,
    currentMaxDomain: number,
    colorBy: 'sum_return' | 'min',
    highlightStations: boolean,
) {
    return nextDataFile
        ? mode === 'stations'
            ? currentRadiusKm != null && currentIdealRangeKm != null
                ? createStationDensityLayer(
                      nextDataFile,
                      currentRadiusKm,
                      currentIdealRangeKm,
                      onDataLoad,
                      handleLoadError,
                  )
                : null
            : currentRadiusKm != null && currentIdealRangeKm != null
              ? createReachabilityLayer(
                    nextDataFile,
                    currentMaxDomain,
                    currentRadiusKm,
                    currentIdealRangeKm,
                    colorBy,
                    highlightStations,
                    onDataLoad,
                    handleLoadError,
                )
              : null
        : null;
}

type MVTPropertiesType = {
    name?: string;
    rank: number;
    layerName: string;
    class: string;
    h3Cell?: string;
};

const splitTileCache = new WeakMap<
    object,
    Map<number | undefined, Feature<Geometry | null>[]>
>();

class ColoredRoadMVTLayer extends MVTLayer<MVTPropertiesType> {
    renderSubLayers(
        props: Parameters<MVTLayer<MVTPropertiesType>['renderSubLayers']>[0],
    ) {
        const resolution = this.props.updateTriggers?.getLineColor?.[0] as
            number | undefined;
        if (Array.isArray(props.data)) {
            const features = props.data as unknown as Feature<
                Geometry,
                MVTPropertiesType
            >[];
            let cached = splitTileCache.get(features);
            if (!cached) {
                cached = new Map();
                splitTileCache.set(features, cached);
            }
            let split = cached.get(resolution);
            if (!split) {
                const roads = filterCarRoads(features);
                split =
                    resolution == null
                        ? roads
                        : splitRoadFeatures(
                              roads,
                              props.tile.index,
                              resolution,
                          );
                cached.set(resolution, split);
            }
            props = {...props, data: split as unknown as typeof props.data};
        }
        const tile = props.tile.index;
        const roadProps = {
            ...props,
            getLineWidth: () => roadLineWidth(tile),
        };
        return super.renderSubLayers(roadProps);
    }
}

function createMvtLayer(
    cells: Map<string, ReachabilityCell | StationDensityCell>,
    color: (cell: ReachabilityCell | StationDensityCell) => Color,
    resolution: number | undefined,
    colorTriggers: unknown[],
) {
    return new ColoredRoadMVTLayer({
        id: 'MVTLayer',
        data: 'https://tiles.openfreemap.org/planet',
        minZoom: 0,
        maxZoom: 11,
        binary: false,
        getFillColor: [240, 240, 240, 0],
        getLineColor: (f: Feature<Geometry, MVTPropertiesType>) => {
            let roadColor: Color;
            if (f.properties.h3Cell) {
                const cell =
                    f.properties.h3Cell && cells.get(f.properties.h3Cell);
                roadColor = cell ? color(cell) : [204, 204, 204];
            } else {
                roadColor = [192, 192, 192];
            }
            return [
                Math.round(roadColor[0] * 0.8),
                Math.round(roadColor[1] * 0.8),
                Math.round(roadColor[2] * 0.8),
                roadColor[3] ?? 255,
            ];
        },
        updateTriggers: {getLineColor: [resolution, cells, ...colorTriggers]},
        getPointRadius: 2,
        pointRadiusUnits: 'pixels',
        stroked: false,
        pickable: false,
    });
}

export function renderMap(
    stationsUrlForCell: (cell: string, radiusKm: number) => string,
    colorBy: ReachabilityColorBy,
    stationReachabilityUrl?: (cell: string, radiusKm: number) => string,
) {
    mountMapAttribution(mapFooter());
    const loadingOverlay = document.createElement('div');
    loadingOverlay.className = 'map-loading-overlay';
    loadingOverlay.hidden = true;
    loadingOverlay.setAttribute('role', 'status');
    loadingOverlay.setAttribute('aria-label', 'Loading map data');

    const loadingSpinner = document.createElement('div');
    loadingSpinner.className = 'map-loading-spinner';
    loadingSpinner.setAttribute('aria-hidden', 'true');
    loadingOverlay.append(loadingSpinner);
    document.body.append(loadingOverlay);

    let currentDataFile: string | null = null;
    let currentRadiusKm: number | null = null;
    let overlayDataFile: string | null = null;
    let stationData: StationDensityCell[] = [];
    let stationRequest = 0;
    let singleStationCell: string | null = null;
    const preferences = readLayerPreferences(
        window.location.search,
        document.cookie,
    );
    const dataLayers = {area: preferences.area, roads: preferences.roads};
    const initialUrl = new URL(window.location.href);
    for (const key of [
        'basemap',
        'area',
        'roads',
        'highlightStations',
    ] as const) {
        if (initialUrl.searchParams.has(key)) {
            saveLayerPreference(key, String(preferences[key]));
            initialUrl.searchParams.delete(key);
        }
    }
    window.history.replaceState(window.history.state, '', initialUrl);
    let currentMaxDomain = 70;
    let currentIdealRangeKm: number | null = null;
    let mode: MapMode = 'reachability';
    let targetCell: string | null = null;
    let searchPin: GeocodingResult | null = null;
    let highlightStations = preferences.highlightStations;
    let basemapStyle = preferences.basemap;
    let loadedDataFile: string | null = null;
    let cells = new Map<string, ReachabilityCell | StationDensityCell>();

    const showLoading = () => {
        loadingOverlay.hidden = false;
    };
    const hideLoading = () => {
        loadingOverlay.hidden = true;
    };
    const errorBanner = document.createElement('div');
    errorBanner.className = 'map-error-banner';
    errorBanner.setAttribute('role', 'alert');
    errorBanner.hidden = true;
    errorBanner.style.cssText =
        'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:1000;background:#b00020;color:#fff;padding:8px 16px;border-radius:4px;';
    document.body.append(errorBanner);
    const handleLoadError = (error: Error) => {
        console.error(error);
        hideLoading();
        errorBanner.textContent = 'Failed to load map data. Please try again.';
        errorBanner.hidden = false;
        window.setTimeout(() => {
            errorBanner.hidden = true;
        }, 6000);
    };
    const activeDataFile = () => overlayDataFile ?? currentDataFile;
    const createLayers = (nextDataFile: string | null) => {
        if (loadedDataFile !== nextDataFile) {
            loadedDataFile = nextDataFile;
            cells = new Map();
        }
        const h3Layer = h3HexLayer(
            nextDataFile,
            'reachability',
            currentRadiusKm,
            currentIdealRangeKm,
            (data) => {
                if (activeDataFile() !== nextDataFile) return;
                cells = new Map(
                    data.map((cell) => [
                        isReachabilityCell(cell)
                            ? cell.cell
                            : cell.station_cell,
                        cell,
                    ]),
                );
                hideLoading();
                deck.setProps({layers: createLayers(nextDataFile)});
            },
            handleLoadError,
            currentMaxDomain,
            colorBy,
            highlightStations,
        );
        const accessor = h3Layer?.props.getFillColor;
        const color = (cell: ReachabilityCell | StationDensityCell): Color =>
            typeof accessor === 'function'
                ? (
                      accessor as (
                          d: ReachabilityCell | StationDensityCell,
                          info: never,
                      ) => Color
                  )(cell, {index: 0, data: [], target: []} as never)
                : [204, 204, 204];
        const firstCell = cells.keys().next().value;
        const colorTriggers = [
            currentMaxDomain,
            currentRadiusKm,
            currentIdealRangeKm,
            colorBy,
            highlightStations,
            mode,
        ];
        const layers = [
            baseMapLayer(basemapStyle),
            h3Layer?.clone({visible: dataLayers.area}),
            dataLayers.roads
                ? createMvtLayer(
                      cells,
                      color,
                      firstCell ? getResolution(firstCell) : undefined,
                      colorTriggers,
                  )
                : null,
            ...createStationLayers(
                stationData,
                targetCell,
                currentRadiusKm,
                currentIdealRangeKm,
            ),
            createTargetPinLayer(mode === 'stations' ? targetCell : null),
            createSearchPinLayer(searchPin?.center ?? null),
        ];
        const layersNonNull = layers.filter((layer) => layer != null);
        console.log(
            'createLayers',
            mode,
            nextDataFile,
            currentRadiusKm,
            currentIdealRangeKm,
            layersNonNull,
        );
        return layersNonNull;
    };

    const LONG_PRESS_MS = 500;
    const LONG_PRESS_MOVE_PX = 10;
    let longPressTimer: ReturnType<typeof setTimeout> | null = null;
    let longPressStart: {x: number; y: number; pointerId: number} | null = null;

    const cancelLongPress = () => {
        if (longPressTimer != null) {
            clearTimeout(longPressTimer);
            longPressTimer = null;
        }
        longPressStart = null;
    };

    const openCellMenuAt = (
        info:
            | PickingInfo<ReachabilityCell | StationDensityCell>
            | null
            | undefined,
        clientX: number,
        clientY: number,
        onSearchPin: boolean,
    ) => {
        const selectedCell =
            info?.object && isReachabilityCell(info.object)
                ? info.object
                : null;
        const options = cellMenuOptions(
            selectedCell,
            searchPin?.center ?? null,
            onSearchPin,
            !!stationReachabilityUrl,
            info?.object
                ? isReachabilityCell(info.object)
                    ? info.object.cell
                    : info.object.station_cell
                : undefined,
        );
        if (!options.showStations && !options.removeSearchPin) {
            hideContextMenu();
            return;
        }
        showStationsItem.hidden = !options.showStations;
        showStationsItem.onclick = selectedCell
            ? () => showStationOverlay(selectedCell.cell)
            : null;
        thisStationItem.hidden = !options.showStationReachability;
        thisStationItem.onclick = selectedCell
            ? () => showSingleStationReachability(selectedCell.cell)
            : null;
        removeSearchPinItem.hidden = !options.removeSearchPin;
        showContextMenu(clientX, clientY);
    };

    const deck = new Deck({
        initialViewState: {main: INITIAL_VIEW_STATE},
        controller: {inertia: false},
        getTooltip: (
            info: PickingInfo<ReachabilityCell | StationDensityCell>,
        ) => {
            const onSearchPin =
                info.layer?.id === 'search_pin' && searchPin != null;
            let cell = onSearchPin ? undefined : info.object;
            if (onSearchPin && searchPin) {
                const viewport = deck.getViewports()[0];
                if (viewport) {
                    const [x, y] = viewport.project(searchPin.center);
                    cell = (
                        deck.pickObject({
                            x,
                            y,
                            layerIds: ['reachability_h3', 'station_density_h3'],
                        }) as PickingInfo<
                            ReachabilityCell | StationDensityCell
                        > | null
                    )?.object;
                }
            }
            let cellText = '';
            if (cell && isReachabilityCell(cell) && cell.sum > 0) {
                const ownStations =
                    cell.own_sum > 0 ? `${cell.own_sum} Stations here\n` : '';
                cellText = `${ownStations}${cell.sum} Stations reach here\n${cell.sum_return} Stations reach here and back\n${displayDistance(cell.min / 1000)} - closest\n${displayDistance(cell.max / 1000)} - farthest`;
            } else if (cell && !isReachabilityCell(cell) && cell.count > 0) {
                cellText = `${cell.count} Charging stations here\n${displayDistance(cell.min / 1000)} to selected point`;
            }
            const text = [onSearchPin ? searchPin?.label : '', cellText]
                .filter(Boolean)
                .join('\n');
            if (!text) return null;
            return {
                text,
                style: {
                    backgroundColor: '#29323c',
                    padding: '16px 16px 10px 20px',
                    borderRadius: '4px',
                },
            };
        },
        views: [
            new MapView({
                id: 'main',
                repeat: true,
            }),
        ],
        layers: createLayers(currentDataFile),
    });

    const closeButton = document.createElement('button');
    closeButton.className = 'map-close-overlay';
    closeButton.type = 'button';
    closeButton.textContent = '×';
    closeButton.hidden = true;
    closeButton.setAttribute('aria-label', 'Return to full map');

    const contextMenu = document.createElement('div');
    contextMenu.className = 'map-context-menu';
    contextMenu.hidden = true;
    contextMenu.setAttribute('role', 'menu');

    const showStationsItem = document.createElement('button');
    showStationsItem.className = 'map-context-menu__item';
    showStationsItem.type = 'button';
    showStationsItem.setAttribute('role', 'menuitem');
    showStationsItem.textContent = 'Show chargers that reach here';
    contextMenu.append(showStationsItem);

    const thisStationItem = document.createElement('button');
    thisStationItem.className = 'map-context-menu__item';
    thisStationItem.type = 'button';
    thisStationItem.setAttribute('role', 'menuitem');
    thisStationItem.textContent = 'Show reachability of this station only';
    thisStationItem.hidden = true;
    contextMenu.append(thisStationItem);

    const removeSearchPinItem = document.createElement('button');
    removeSearchPinItem.className = 'map-context-menu__item';
    removeSearchPinItem.type = 'button';
    removeSearchPinItem.setAttribute('role', 'menuitem');
    removeSearchPinItem.textContent = 'Remove search pin';
    removeSearchPinItem.onclick = () => {
        searchPin = null;
        hideContextMenu();
        deck.setProps({layers: createLayers(activeDataFile())});
    };
    contextMenu.append(removeSearchPinItem);

    const hideContextMenu = () => {
        contextMenu.hidden = true;
    };

    const showContextMenu = (x: number, y: number) => {
        contextMenu.hidden = false;
        contextMenu.style.left = `${x}px`;
        contextMenu.style.top = `${y}px`;
    };

    const exitStationOverlay = () => {
        if (mode !== 'stations' && overlayDataFile == null) return;
        mode = 'reachability';
        overlayDataFile = null;
        targetCell = null;
        stationData = [];
        stationRequest++;
        singleStationCell = null;
        closeButton.hidden = true;
        deck.setProps({layers: createLayers(currentDataFile)});
    };

    const showStationOverlay = (cell: string) => {
        console.log('showStationOverlay', cell);
        if (currentRadiusKm == null) return;
        mode = 'stations';
        singleStationCell = null;
        targetCell = cell;
        overlayDataFile = null;
        stationData = [];
        const request = ++stationRequest;
        fetch(stationsUrlForCell(cell, currentRadiusKm))
            .then((response) => {
                if (!response.ok)
                    throw new Error(
                        `Failed to load stations: ${response.status}`,
                    );
                return response.json() as Promise<StationDensityCell[]>;
            })
            .then((data) => {
                if (request !== stationRequest) return;
                stationData = data;
                hideLoading();
                deck.setProps({layers: createLayers(activeDataFile())});
            })
            .catch((error: Error) => {
                if (request === stationRequest) handleLoadError(error);
            });
        closeButton.hidden = false;
        hideContextMenu();
        showLoading();
        deck.setProps({layers: createLayers(activeDataFile())});
    };

    const showSingleStationReachability = (cell: string) => {
        if (currentRadiusKm == null || !stationReachabilityUrl) return;
        mode = 'reachability';
        targetCell = null;
        stationData = [];
        stationRequest++;
        singleStationCell = cell;
        overlayDataFile = stationReachabilityUrl(cell, currentRadiusKm);
        closeButton.hidden = false;
        hideContextMenu();
        showLoading();
        deck.setProps({layers: createLayers(overlayDataFile)});
    };

    closeButton.addEventListener('click', exitStationOverlay);

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            hideContextMenu();
            exitStationOverlay();
        }
    });

    document.addEventListener('pointerdown', (event) => {
        if (
            !contextMenu.hidden &&
            !contextMenu.contains(event.target as Node)
        ) {
            hideContextMenu();
        }
    });

    const pickCellAtClient = (clientX: number, clientY: number) => {
        const canvasEl = deck.getCanvas();
        if (!canvasEl) return null;
        const rect = canvasEl.getBoundingClientRect();
        if (!dataLayers.area && dataLayers.roads) {
            const viewport = deck.getViewports()[0];
            const firstCell = cells.keys().next().value;
            if (!viewport || !firstCell) return null;
            const [lng, lat] = viewport.unproject([
                clientX - rect.left,
                clientY - rect.top,
            ]);
            if (lat < -90 || lat > 90) return null;
            const object = cells.get(
                latLngToCell(lat, lng, getResolution(firstCell)),
            );
            return object
                ? ({object} as PickingInfo<
                      ReachabilityCell | StationDensityCell
                  >)
                : null;
        }
        if (!dataLayers.area) return null;
        return deck.pickObject({
            x: clientX - rect.left,
            y: clientY - rect.top,
            radius: 4,
            layerIds: ['reachability_h3', 'station_density_h3'],
        }) as PickingInfo<ReachabilityCell | StationDensityCell> | null;
    };

    const isSearchPinAtClient = (clientX: number, clientY: number) => {
        const canvas = deck.getCanvas();
        if (!canvas || !searchPin) return false;
        const rect = canvas.getBoundingClientRect();
        return !!deck.pickObject({
            x: clientX - rect.left,
            y: clientY - rect.top,
            radius: 4,
            layerIds: ['search_pin'],
        })?.object;
    };

    const openMapMenuAt = (x: number, y: number) => {
        const onPin = isSearchPinAtClient(x, y);
        let cellInfo = pickCellAtClient(x, y);
        if (onPin && searchPin) {
            const viewport = deck.getViewports()[0];
            const canvas = deck.getCanvas();
            if (viewport && canvas) {
                const [px, py] = viewport.project(searchPin.center);
                const rect = canvas.getBoundingClientRect();
                cellInfo = pickCellAtClient(rect.left + px, rect.top + py);
            }
        }
        openCellMenuAt(cellInfo, x, y, onPin);
    };

    const isOnMapCanvas = (target: EventTarget | null) => {
        const canvasEl = deck.getCanvas();
        if (!canvasEl || !(target instanceof Node)) return false;
        const root = canvasEl.parentElement;
        if (
            root &&
            root !== document.body &&
            root !== document.documentElement
        ) {
            return root.contains(target);
        }
        return target === canvasEl;
    };

    const onMapContextMenu = (event: Event) => {
        const mouseEvent = event as MouseEvent;
        if (!isOnMapCanvas(event.target)) return;
        event.preventDefault();
        event.stopPropagation();
        if ('stopImmediatePropagation' in event)
            event.stopImmediatePropagation();
        cancelLongPress();
        openMapMenuAt(mouseEvent.clientX, mouseEvent.clientY);
    };

    const onMapPointerDown = (event: PointerEvent) => {
        if (!isOnMapCanvas(event.target)) return;
        if (event.button === 2) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        cancelLongPress();
        longPressStart = {
            x: event.clientX,
            y: event.clientY,
            pointerId: event.pointerId,
        };
        longPressTimer = setTimeout(() => {
            const start = longPressStart;
            longPressTimer = null;
            longPressStart = null;
            if (!start) return;
            openMapMenuAt(start.x, start.y);
        }, LONG_PRESS_MS);
    };

    const onMapPointerMove = (event: PointerEvent) => {
        if (!longPressStart || event.pointerId !== longPressStart.pointerId)
            return;
        const dx = event.clientX - longPressStart.x;
        const dy = event.clientY - longPressStart.y;
        if (dx * dx + dy * dy > LONG_PRESS_MOVE_PX * LONG_PRESS_MOVE_PX) {
            cancelLongPress();
        }
    };

    let menuEventsBound = false;
    const bindMapMenuEvents = () => {
        if (menuEventsBound) return;
        menuEventsBound = true;
        document.addEventListener('contextmenu', onMapContextMenu, {
            capture: true,
        });
        document.addEventListener('pointerdown', onMapPointerDown, {
            capture: true,
        });
        document.addEventListener('pointermove', onMapPointerMove, {
            capture: true,
        });
        document.addEventListener('pointerup', cancelLongPress, {
            capture: true,
        });
        document.addEventListener('pointercancel', cancelLongPress, {
            capture: true,
        });
    };

    bindMapMenuEvents();

    const layersTab = document.createElement('section');
    layersTab.className = 'reachability-filter map-layers-tab';
    layersTab.setAttribute('aria-label', 'Map layers');
    const layersToggle = document.createElement('button');
    layersToggle.className = 'reachability-filter__toggle';
    layersToggle.type = 'button';
    layersToggle.setAttribute('aria-label', 'Layers');
    layersToggle.setAttribute('aria-expanded', 'false');
    const layersIcon = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'svg',
    );
    layersIcon.setAttribute('viewBox', '0 0 24 24');
    layersIcon.setAttribute('aria-hidden', 'true');
    layersIcon.classList.add('reachability-filter__icon');
    const layersIconPath = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'path',
    );
    layersIconPath.setAttribute(
        'd',
        'M12 3l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
    );
    layersIconPath.setAttribute('fill', 'none');
    layersIconPath.setAttribute('stroke', 'currentColor');
    layersIconPath.setAttribute('stroke-linecap', 'round');
    layersIconPath.setAttribute('stroke-linejoin', 'round');
    layersIconPath.setAttribute('stroke-width', '1.8');
    layersIcon.append(layersIconPath);
    const layersLabel = document.createElement('span');
    layersLabel.className = 'reachability-filter__summary';
    layersLabel.textContent = 'Layers';
    layersToggle.append(layersIcon, layersLabel);
    const layersBody = document.createElement('div');
    layersBody.className = 'reachability-filter__menu map-layers-menu';
    layersBody.hidden = true;
    const basemapLabel = createBasemapSelect((style) => {
        basemapStyle = style;
        saveLayerPreference('basemap', style);
        deck.setProps({layers: createLayers(activeDataFile())});
    }, basemapStyle);
    const highlightLabel = document.createElement('label');
    const highlightCheckbox = document.createElement('input');
    highlightCheckbox.type = 'checkbox';
    highlightCheckbox.checked = highlightStations;
    highlightCheckbox.addEventListener('change', () => {
        highlightStations = highlightCheckbox.checked;
        saveLayerPreference('highlightStations', String(highlightStations));
        deck.setProps({layers: createLayers(activeDataFile())});
    });
    highlightLabel.append(highlightCheckbox, 'Highlight charging stations');
    const dataLayerFieldset = createDataLayerSelect((layer, checked) => {
        dataLayers[layer] = checked;
        saveLayerPreference(layer, String(checked));
        deck.setProps({layers: createLayers(activeDataFile())});
    }, dataLayers);
    layersBody.append(basemapLabel, dataLayerFieldset, highlightLabel);
    const layersPanel = registerControlPanel(() => setLayersOpen(false));
    const setLayersOpen = (isOpen: boolean) => {
        if (isOpen) layersPanel.open();
        else layersPanel.close();
        layersBody.hidden = !isOpen;
        layersToggle.setAttribute('aria-expanded', String(isOpen));
    };
    layersToggle.addEventListener('click', () =>
        setLayersOpen(layersBody.hidden === true),
    );
    bindLayerPickerDismissal(
        document,
        layersTab,
        () => !layersBody.hidden,
        () => setLayersOpen(false),
        () => layersToggle.focus(),
    );
    layersTab.append(layersToggle, layersBody);

    document.body.append(closeButton, contextMenu, layersTab);

    createGeocodingSearch(document.body, (result) => {
        searchPin = result;
        hideContextMenu();
        deck.setProps({layers: createLayers(activeDataFile())});
        const viewport = deck.getViewports()[0];
        if (!viewport) return;
        const [longitude, latitude] = result.center;
        const fitted =
            result.bbox &&
            result.bbox[0] < result.bbox[2] &&
            result.bbox[1] < result.bbox[3]
                ? new WebMercatorViewport({
                      width: viewport.width,
                      height: viewport.height,
                  }).fitBounds(
                      [
                          [result.bbox[0], result.bbox[1]],
                          [result.bbox[2], result.bbox[3]],
                      ],
                      {
                          padding: Math.min(
                              80,
                              viewport.width / 4,
                              viewport.height / 4,
                          ),
                          maxZoom: SEARCH_MAX_ZOOM,
                      },
                  )
                : {longitude, latitude, zoom: SEARCH_MAX_ZOOM};
        deck.setProps({
            initialViewState: {
                main: {
                    longitude: fitted.longitude,
                    latitude: fitted.latitude,
                    zoom: fitted.zoom,
                    bearing: 0,
                    pitch: 30,
                    transitionDuration: 700,
                },
            },
        });
    });

    return {
        setDataUrl: (nextDataFile: string, radiusKm: number) => {
            currentDataFile = nextDataFile;
            currentRadiusKm = radiusKm;
            if (mode === 'stations') {
                if (!targetCell) return;
                showStationOverlay(targetCell);
                return;
            }
            if (singleStationCell && stationReachabilityUrl) {
                overlayDataFile = stationReachabilityUrl(
                    singleStationCell,
                    radiusKm,
                );
            }
            showLoading();
            deck.setProps({layers: createLayers(activeDataFile())});
        },
        setMaxDomain: (nextMaxDomain: number) => {
            currentMaxDomain = nextMaxDomain;
            deck.setProps({layers: createLayers(activeDataFile())});
        },
        setIdealRange: (nextIdealRange: number) => {
            currentIdealRangeKm = nextIdealRange;
            deck.setProps({layers: createLayers(activeDataFile())});
        },
    };
}
