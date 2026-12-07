import {registerControlPanel} from './control-panels';

export interface GeocodingResult {
    center: [number, number];
    bbox?: [number, number, number, number];
    label: string;
}

let nextId = 0;

interface PhotonFeature {
    geometry?: {type?: string; coordinates?: number[]};
    properties?: {
        name?: string;
        street?: string;
        housenumber?: string;
        city?: string;
        state?: string;
        country?: string;
        extent?: number[];
    };
}

export function createGeocodingSearch(
    container: HTMLElement,
    onSelect: (result: GeocodingResult) => void,
): () => void {
    const root = document.createElement('div');
    root.className = 'geocoding-search';
    const panelId = `geocoding-search-${++nextId}`;
    root.innerHTML = `
    <button class="geocoding-search__toggle" type="button" aria-label="Open location search" aria-expanded="false" aria-controls="${panelId}">
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="m16 16 5 5"></path></svg>
    </button>
    <div class="geocoding-search__panel" id="${panelId}" hidden>
      <input class="geocoding-search__input" type="search" placeholder="Search for a location" aria-label="Search for a location" autocomplete="off">
      <div class="geocoding-search__results" aria-live="polite"></div>
    </div>`;
    const toggle = root.querySelector<HTMLButtonElement>(
        '.geocoding-search__toggle',
    )!;
    const panel = root.querySelector<HTMLDivElement>(
        '.geocoding-search__panel',
    )!;
    const search = root.querySelector<HTMLInputElement>(
        '.geocoding-search__input',
    )!;
    const results = root.querySelector<HTMLDivElement>(
        '.geocoding-search__results',
    )!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | undefined;
    let generation = 0;
    function cancelSearch() {
        clearTimeout(timer);
        request?.abort();
        generation++;
    }
    const controlPanel = registerControlPanel(() => close(false));
    function close(restoreFocus = true) {
        cancelSearch();
        results.replaceChildren();
        controlPanel.close();
        panel.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        if (restoreFocus) toggle.focus();
    }
    toggle.addEventListener('click', () => {
        if (!panel.hidden) {
            close();
            return;
        }
        controlPanel.open();
        panel.hidden = false;
        toggle.setAttribute('aria-expanded', 'true');
        search.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && !panel.hidden) close();
    };
    const onPointerDown = (event: PointerEvent) => {
        if (!panel.hidden && !event.composedPath().includes(root)) close(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    search.addEventListener('input', () => {
        cancelSearch();
        results.replaceChildren();
        const query = search.value.trim();
        if (!query) return;
        const current = generation;
        timer = setTimeout(async () => {
            request = new AbortController();
            try {
                const params = new URLSearchParams({q: query, limit: '5'});
                const response = await fetch(
                    `https://photon.komoot.io/api/?${params}`,
                    {signal: request.signal},
                );
                if (!response.ok) throw new Error('Search failed');
                const data = (await response.json()) as {
                    features?: PhotonFeature[];
                };
                if (current !== generation) return;
                for (const feature of data.features ?? []) {
                    const coordinates = feature.geometry?.coordinates;
                    if (
                        feature.geometry?.type !== 'Point' ||
                        !coordinates ||
                        !Number.isFinite(coordinates[0]) ||
                        !Number.isFinite(coordinates[1])
                    )
                        continue;
                    const properties = feature.properties ?? {};
                    const address = [properties.housenumber, properties.street]
                        .filter(Boolean)
                        .join(' ');
                    const label =
                        [
                            ...new Set(
                                [
                                    properties.name,
                                    address,
                                    properties.city,
                                    properties.state,
                                    properties.country,
                                ].filter((part): part is string =>
                                    Boolean(part),
                                ),
                            ),
                        ].join(', ') || query;
                    const extent = properties.extent;
                    const bbox: GeocodingResult['bbox'] =
                        extent?.length === 4 && extent.every(Number.isFinite)
                            ? [extent[0], extent[3], extent[2], extent[1]]
                            : undefined;
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'geocoding-search__result';
                    button.textContent = label;
                    button.addEventListener('click', () => {
                        search.value = label;
                        close();
                        onSelect({
                            center: [coordinates[0], coordinates[1]],
                            label,
                            bbox,
                        });
                    });
                    results.append(button);
                }
                if (!results.childElementCount)
                    results.textContent = 'No locations found';
            } catch {
                if (current === generation)
                    results.textContent = 'Location search unavailable';
            }
        }, 300);
    });
    container.append(root);
    return () => {
        cancelSearch();
        controlPanel.dispose();
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('pointerdown', onPointerDown);
        root.remove();
    };
}
