import {
    type Color,
    Deck,
    MapView,
    type PickingInfo,
    WebMercatorViewport,
} from '@deck.gl/core';
import {H3HexagonLayer} from '@deck.gl/geo-layers';
import {IconLayer} from '@deck.gl/layers';
import {BasemapLayer} from '@deck.gl-community/basemap-layers';
import {colorContinuous} from '@deck.gl/carto';
import {cellToLatLng} from 'h3-js';
import type {ReachabilityCell} from '../types/reachability';
import type {StationDensityCell} from '../types/stations';
import {createGeocodingSearch, type GeocodingResult} from './geocoding-search';
import {registerControlPanel} from './control-panels';
import {mapFooter} from '../nav/map-footer';
import {mountMapAttribution} from './attribution';
import {displayDistance} from '../tools/localization';
import {createBasemapSelect} from './basemap-select';
import {cellMenuOptions} from './cell-menu';

const INITIAL_VIEW_STATE = {
    latitude: 42.8,
    longitude: -96.45,
    zoom: 3,
    bearing: 0,
    pitch: 30,
};
const SEARCH_MAX_ZOOM = 8;

type MapMode = 'reachability' | 'stations';
type ReachabilityColorBy = 'sum_return' | 'min';

function createReachabilityLayer(
    data: string,
    maxDomain: number,
    radiusKm: number,
    idealRangeKm: number,
    colorBy: ReachabilityColorBy,
    highlightStations: boolean,
    onDataLoad: () => void,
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
        colors: 'Emrld',
        nullColor: [204, 204, 204],
    });
    const colorScaleOrange = colorContinuous<ReachabilityCell>({
        attr: (d: ReachabilityCell) => {
            if (d.sum_return > maxDomain) {
                return maxDomain;
            } else {
                return d.sum_return;
            }
        },
        domain: [0, maxDomain],
        colors: 'Purp',
        nullColor: [204, 204, 204],
    });
    const colorScaleRed = colorContinuous<ReachabilityCell>({
        attr: (d: ReachabilityCell) => {
            if (d.sum_return > maxDomain) {
                return maxDomain;
            } else {
                return d.sum_return;
            }
        },
        domain: [0, maxDomain],
        colors: 'Burg',
        nullColor: [204, 204, 204],
    });
    const minDistanceDomain = radiusKm * 1000;
    const minDistanceAttr = (d: ReachabilityCell) =>
        Math.min(d.min, minDistanceDomain);
    const minDistanceColorScaleGreen = colorContinuous<ReachabilityCell>({
        attr: minDistanceAttr,
        domain: [minDistanceDomain, 0],
        colors: 'Emrld',
        nullColor: [204, 204, 204],
    });
    const minDistanceColorScaleOrange = colorContinuous<ReachabilityCell>({
        attr: minDistanceAttr,
        domain: [minDistanceDomain, 0],
        colors: 'Purp',
        nullColor: [204, 204, 204],
    });
    const minDistanceColorScaleRed = colorContinuous<ReachabilityCell>({
        attr: minDistanceAttr,
        domain: [minDistanceDomain, 0],
        colors: 'Burg',
        nullColor: [204, 204, 204],
    });
    return new H3HexagonLayer<ReachabilityCell>({
        id: 'reachability_h3',
        data,
        onDataLoad,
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
                if (colorBy === 'min') {
                    if (d.min < closeThresholdM) {
                        returnColor = minDistanceColorScaleGreen(d, info);
                    } else if (d.min < midThresholdM) {
                        returnColor = minDistanceColorScaleOrange(d, info);
                    } else {
                        returnColor = minDistanceColorScaleRed(d, info);
                    }
                } else {
                    if (d.min < closeThresholdM) {
                        returnColor = colorScaleGreen(d, info);
                    } else if (d.min < midThresholdM) {
                        returnColor = colorScaleOrange(d, info);
                    } else {
                        returnColor = colorScaleRed(d, info);
                    }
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

let pinIconUrl: string | null = null;

function createPinIconUrl() {
    if (pinIconUrl) return pinIconUrl;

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
    context.fillStyle = '#2563eb';
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = '#fff';
    context.stroke();

    context.beginPath();
    context.arc(24, 24, 7, 0, Math.PI * 2);
    context.fillStyle = '#fff';
    context.fill();

    pinIconUrl = canvas.toDataURL('image/png');
    return pinIconUrl;
}

function createStationDensityLayer(
    data: string,
    radiusKm: number,
    idealRangeKm: number,
    onDataLoad: () => void,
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
        colors: 'Emrld',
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
        onDataLoad,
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
    let currentMaxDomain = 70;
    let currentIdealRangeKm: number | null = null;
    let mode: MapMode = 'reachability';
    let targetCell: string | null = null;
    let searchPin: GeocodingResult | null = null;
    let highlightStations = true;
    let basemapStyle = 'street';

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
        const layers = [
            baseMapLayer(basemapStyle),
            nextDataFile
                ? mode === 'stations'
                    ? currentRadiusKm != null && currentIdealRangeKm != null
                        ? createStationDensityLayer(
                              nextDataFile,
                              currentRadiusKm,
                              currentIdealRangeKm,
                              hideLoading,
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
                            hideLoading,
                            handleLoadError,
                        )
                      : null
                : null,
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
            mode === 'reachability' &&
            info?.object &&
            isReachabilityCell(info.object)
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
        closeButton.hidden = true;
        showLoading();
        deck.setProps({layers: createLayers(currentDataFile)});
    };

    const showStationOverlay = (cell: string) => {
        console.log('showStationOverlay', cell);
        if (currentRadiusKm == null) return;
        mode = 'stations';
        targetCell = cell;
        overlayDataFile = stationsUrlForCell(cell, currentRadiusKm);
        closeButton.hidden = false;
        hideContextMenu();
        showLoading();
        deck.setProps({layers: createLayers(overlayDataFile)});
    };

    const showSingleStationReachability = (cell: string) => {
        if (currentRadiusKm == null || !stationReachabilityUrl) return;
        mode = 'reachability';
        targetCell = null;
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
        deck.setProps({layers: createLayers(activeDataFile())});
    });
    const highlightLabel = document.createElement('label');
    const highlightCheckbox = document.createElement('input');
    highlightCheckbox.type = 'checkbox';
    highlightCheckbox.checked = highlightStations;
    highlightCheckbox.addEventListener('change', () => {
        highlightStations = highlightCheckbox.checked;
        deck.setProps({layers: createLayers(activeDataFile())});
    });
    highlightLabel.append(highlightCheckbox, 'Highlight charging stations');
    layersBody.append(basemapLabel, highlightLabel);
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
                overlayDataFile = stationsUrlForCell(targetCell, radiusKm);
                showLoading();
                deck.setProps({layers: createLayers(overlayDataFile)});
                return;
            }
            showLoading();
            deck.setProps({layers: createLayers(currentDataFile)});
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
