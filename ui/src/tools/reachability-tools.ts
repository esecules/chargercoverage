import {createNetworkPicker} from './network-picker';
import {registerControlPanel} from '../map/control-panels';
import {
    displayDistance,
    distanceToKm,
    distanceUnit,
    distanceValue,
    setDistanceUnit,
} from './localization';

interface ReachabilityToolsOptions {
    initialRangeKm: number;
    initialIdealRangeKm?: number;
    initialMinimumFilters?: ReachabilityMinimumFilters;
    initialIncludeFerries?: boolean;
    initialNetworks?: string[];
    initialMaxDomain?: number;
    onRadiusChange: (radiusKm: number) => void;
    onMaxDomainChange: (maxDomain: number) => void;
    onIdealRangeChange: (idealRangeKm: number) => void;
    onMinimumFiltersChange: (filters: ReachabilityMinimumFilters) => void;
    onIncludeFerriesChange: (includeFerries: boolean) => void;
    onNetworksChange: (networks: string) => void;
}

export interface ReachabilityMinimumFilters {
    dc_min: number;
    l2_min: number;
    l1_min: number;
}

export function mountReachabilityTools({
    initialRangeKm,
    initialIdealRangeKm,
    initialMinimumFilters,
    initialIncludeFerries,
    initialNetworks,
    initialMaxDomain,
    onRadiusChange,
    onMaxDomainChange,
    onIdealRangeChange,
    onMinimumFiltersChange,
    onIncludeFerriesChange,
    onNetworksChange,
}: ReachabilityToolsOptions) {
    const filter = document.createElement('section');
    filter.className = 'reachability-filter';
    filter.setAttribute('aria-label', 'Reachability filters');

    const toggle = document.createElement('button');
    toggle.className = 'reachability-filter__toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'Open filters');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'reachability-filter-menu');

    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.classList.add('reachability-filter__icon');

    const iconPath = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'path',
    );
    iconPath.setAttribute('d', 'M4 5h16l-6.5 7.5v5L10.5 20v-7.5L4 5z');
    iconPath.setAttribute('fill', 'none');
    iconPath.setAttribute('stroke', 'currentColor');
    iconPath.setAttribute('stroke-linecap', 'round');
    iconPath.setAttribute('stroke-linejoin', 'round');
    iconPath.setAttribute('stroke-width', '1.8');
    icon.append(iconPath);

    const summary = document.createElement('span');
    summary.className = 'reachability-filter__summary';
    toggle.append(icon, summary);

    const menu = document.createElement('div');
    menu.className = 'reachability-filter__menu';
    menu.id = 'reachability-filter-menu';
    menu.hidden = true;

    const tools = document.createElement('section');
    tools.className = 'reachability-tools';
    tools.setAttribute('aria-label', 'Reachability tools');

    let currentRangeKm = initialRangeKm;
    const idealRangeMax = () => Math.min(1000, Math.floor(currentRangeKm / 2));
    const clampIdealRange = (value: number) =>
        Math.min(idealRangeMax(), Math.max(0, Math.round(value)));
    let currentIdealRangeKm = clampIdealRange(
        initialIdealRangeKm ?? Math.round(initialRangeKm * 0.35),
    );
    let idealRangeRatio = currentIdealRangeKm / currentRangeKm;
    let currentRadiusKm = Math.min(
        1000,
        Math.max(10, Math.round(currentRangeKm)),
    );
    let currentMinimumFilters: ReachabilityMinimumFilters =
        initialMinimumFilters ?? {dc_min: 2, l2_min: 0, l1_min: 0};
    let currentIncludeFerries = initialIncludeFerries ?? true;
    let currentNetworkCount = initialNetworks?.length ?? 0;

    let ready = false;
    const pending = new Map<string, () => void>();
    const queueChange = (key: string, fn: () => void) => {
        if (!ready) fn();
        else pending.set(key, fn);
    };
    const applyPending = () => {
        const fns = [...pending.values()];
        pending.clear();
        fns.forEach((fn) => fn());
    };

    const updateSummary = () => {
        summary.textContent = [
            currentNetworkCount === 0
                ? 'All networks'
                : `${currentNetworkCount} network${currentNetworkCount === 1 ? '' : 's'}`,
            `Range: ${displayDistance(currentRangeKm)}`,
            currentIncludeFerries ? 'Include ferries' : 'Exclude ferries',
            currentMinimumFilters.dc_min > 0
                ? `DC ≥${currentMinimumFilters.dc_min}`
                : '',
            currentMinimumFilters.l2_min > 0
                ? `L2 ≥${currentMinimumFilters.l2_min}`
                : '',
            currentMinimumFilters.l1_min > 0
                ? `L1 ≥${currentMinimumFilters.l1_min}`
                : '',
        ]
            .filter((value) => value !== '')
            .join(' · ');
        toggle.setAttribute(
            'aria-label',
            `${menu.hidden ? 'Open' : 'Close'} filters. ${summary.textContent}`,
        );
    };

    const unitLabel = document.createElement('label');
    unitLabel.className = 'reachability-tools__unit-switch';
    const unitInput = document.createElement('input');
    unitInput.type = 'checkbox';
    unitInput.setAttribute('role', 'switch');
    unitInput.setAttribute('aria-label', 'Use miles');
    unitInput.checked = distanceUnit() === 'mi';
    unitInput.addEventListener('change', () => {
        setDistanceUnit(unitInput.checked ? 'mi' : 'km');
        rangeLabel.textContent = `Your car's max range (${distanceUnit()})`;
        idealRangeLabel.textContent = `Ideal Distance Between Chargers (${distanceUnit()})`;
        rangeInput.value = String(distanceValue(currentRangeKm));
        idealRangeInput.max = String(distanceValue(idealRangeMax()));
        idealRangeInput.value = String(distanceValue(currentIdealRangeKm));
        rangeInput.dispatchEvent(new Event('input'));
        idealRangeInput.dispatchEvent(new Event('input'));
        updateSummary();
    });
    const unitTrack = document.createElement('span');
    unitTrack.className = 'reachability-tools__unit-track';
    unitTrack.setAttribute('aria-hidden', 'true');
    const kmLabel = document.createElement('span');
    kmLabel.textContent = 'Kilometres';
    const miLabel = document.createElement('span');
    miLabel.textContent = 'Miles';
    unitLabel.append(kmLabel, unitInput, unitTrack, miLabel);

    const rangeLabel = document.createElement('label');
    rangeLabel.className = 'reachability-tools__label';
    rangeLabel.htmlFor = 'reachability-max-range';
    rangeLabel.textContent = `Your car's max range (${distanceUnit()})`;

    const rangeInput = document.createElement('input');
    rangeInput.className = 'reachability-tools__input';
    rangeInput.id = 'reachability-max-range';
    rangeInput.type = 'number';
    rangeInput.min = '0';
    rangeInput.step = 'any';
    rangeInput.value = String(distanceValue(initialRangeKm));
    rangeInput.setAttribute('aria-label', "Your car's maximum range");

    const idealRangeLabel = document.createElement('label');
    idealRangeLabel.className = 'reachability-tools__label';
    idealRangeLabel.htmlFor = 'reachability-ideal-range';
    idealRangeLabel.textContent = `Ideal Distance Between Chargers (${distanceUnit()})`;

    const idealRangeInput = document.createElement('input');
    idealRangeInput.className = 'reachability-tools__input';
    idealRangeInput.id = 'reachability-ideal-range';
    idealRangeInput.type = 'number';
    idealRangeInput.min = '0';
    idealRangeInput.step = 'any';
    idealRangeInput.max = String(distanceValue(idealRangeMax()));
    idealRangeInput.value = String(distanceValue(currentIdealRangeKm));
    idealRangeInput.setAttribute(
        'aria-label',
        "How far apart you'd prefer charging stations to be",
    );

    let currentMaxDomain = initialMaxDomain ?? 50;

    const maxDomainLabel = document.createElement('label');
    maxDomainLabel.className = 'reachability-tools__label';
    maxDomainLabel.htmlFor = 'reachability-max-domain';
    maxDomainLabel.textContent = 'Color scale max (stations)';

    const maxDomainInput = document.createElement('input');
    maxDomainInput.className = 'reachability-tools__input';
    maxDomainInput.id = 'reachability-max-domain';
    maxDomainInput.type = 'number';
    maxDomainInput.min = '1';
    maxDomainInput.step = '1';
    maxDomainInput.value = String(currentMaxDomain);
    maxDomainInput.setAttribute(
        'aria-label',
        'Maximum station count for the map color scale',
    );

    const minimumFilters = document.createElement('fieldset');
    minimumFilters.className = 'reachability-tools__presets';

    const minimumFiltersLegend = document.createElement('legend');
    minimumFiltersLegend.textContent = 'Minimum station counts';
    minimumFilters.append(minimumFiltersLegend);

    const includeFerriesLabel = document.createElement('label');
    includeFerriesLabel.className = 'reachability-tools__preset';

    const includeFerriesInput = document.createElement('input');
    includeFerriesInput.type = 'checkbox';
    includeFerriesInput.checked = currentIncludeFerries;
    includeFerriesInput.addEventListener('change', () => {
        currentIncludeFerries = includeFerriesInput.checked;
        updateSummary();
        const value = currentIncludeFerries;
        queueChange('ferries', () => onIncludeFerriesChange(value));
    });

    const includeFerriesText = document.createElement('span');
    includeFerriesText.textContent = 'Include Ferries';
    includeFerriesLabel.append(includeFerriesInput, includeFerriesText);

    const minimumFilterLabels: Record<
        keyof ReachabilityMinimumFilters,
        string
    > = {
        dc_min: 'Minimum DC chargers',
        l2_min: 'Minimum L2 chargers',
        l1_min: 'Minimum L1 chargers',
    };

    (['dc_min', 'l2_min', 'l1_min'] as const).forEach((filterName) => {
        const filterLabel = document.createElement('label');
        filterLabel.className = 'reachability-tools__label';
        filterLabel.htmlFor = `reachability-${filterName}`;
        filterLabel.textContent = minimumFilterLabels[filterName];

        const filterInput = document.createElement('input');
        filterInput.className = 'reachability-tools__input';
        filterInput.id = `reachability-${filterName}`;
        filterInput.type = 'number';
        filterInput.min = '0';
        filterInput.step = '1';
        filterInput.value = String(currentMinimumFilters[filterName]);
        filterInput.setAttribute('aria-label', minimumFilterLabels[filterName]);

        const commitMinimumFilterInput = () => {
            const enteredValue = Number(filterInput.value);
            if (
                filterInput.value.trim() === '' ||
                !Number.isFinite(enteredValue) ||
                enteredValue < 0
            ) {
                filterInput.value = String(currentMinimumFilters[filterName]);
                return;
            }

            const nextValue = Math.max(0, Math.round(enteredValue));
            filterInput.value = String(nextValue);
            if (nextValue === currentMinimumFilters[filterName]) return;

            currentMinimumFilters = {
                ...currentMinimumFilters,
                [filterName]: nextValue,
            };
            updateSummary();
            const next = {...currentMinimumFilters};
            queueChange('minimum', () => onMinimumFiltersChange(next));
        };

        filterInput.addEventListener('change', commitMinimumFilterInput);
        filterInput.addEventListener('blur', commitMinimumFilterInput);
        minimumFilters.append(filterLabel, filterInput);
    });

    const networkPicker = createNetworkPicker({
        id: 'reachability-networks',
        initialSelected: initialNetworks ?? [],
        onChange: (networks) => {
            currentNetworkCount = networks.length;
            updateSummary();
            const value = networks.join(',');
            queueChange('networks', () => onNetworksChange(value));
        },
    });

    const updateRadius = (force = false) => {
        const radiusKm = Math.min(
            1000,
            Math.max(20, Math.round(currentRangeKm)),
        );

        if (!force && radiusKm === currentRadiusKm) return;
        currentRadiusKm = radiusKm;
        if (force) onRadiusChange(radiusKm);
        else queueChange('radius', () => onRadiusChange(radiusKm));
    };

    const updateIdealRangeRadius = (immediate = false) => {
        const idealRadiusKm = clampIdealRange(currentIdealRangeKm);
        currentIdealRangeKm = idealRadiusKm;
        if (immediate) onIdealRangeChange(idealRadiusKm);
        else queueChange('ideal', () => onIdealRangeChange(idealRadiusKm));
    };

    const commitRangeInput = () => {
        const enteredRange = Number(rangeInput.value);
        if (
            rangeInput.value.trim() === '' ||
            !Number.isFinite(enteredRange) ||
            enteredRange <= 0
        ) {
            rangeInput.value = String(distanceValue(currentRangeKm));
            return;
        }

        const nextRangeKm = Math.max(1, distanceToKm(enteredRange));
        if (nextRangeKm === currentRangeKm) {
            rangeInput.value = String(distanceValue(currentRangeKm));
            return;
        }
        currentRangeKm = nextRangeKm;
        rangeInput.value = String(distanceValue(currentRangeKm));
        idealRangeInput.max = String(distanceValue(idealRangeMax()));
        currentIdealRangeKm = clampIdealRange(currentRangeKm * idealRangeRatio);
        updateIdealRangeRadius();
        idealRangeInput.value = String(distanceValue(currentIdealRangeKm));
        idealRangeInput.dispatchEvent(new Event('input'));
        updateSummary();
        updateRadius();
    };

    rangeInput.addEventListener('change', commitRangeInput);
    rangeInput.addEventListener('blur', commitRangeInput);

    const commitIdealRangeInput = () => {
        const enteredRange = Number(idealRangeInput.value);
        if (
            idealRangeInput.value.trim() === '' ||
            !Number.isFinite(enteredRange) ||
            enteredRange < 0
        ) {
            idealRangeInput.value = String(distanceValue(currentIdealRangeKm));
            return;
        }

        const nextIdealRangeKm = clampIdealRange(distanceToKm(enteredRange));
        idealRangeInput.value = String(distanceValue(nextIdealRangeKm));
        if (nextIdealRangeKm === currentIdealRangeKm) return;
        currentIdealRangeKm = nextIdealRangeKm;
        idealRangeRatio = currentIdealRangeKm / currentRangeKm;
        updateSummary();
        updateIdealRangeRadius();
    };

    idealRangeInput.addEventListener('change', commitIdealRangeInput);
    idealRangeInput.addEventListener('blur', commitIdealRangeInput);

    const makeSlider = (
        input: HTMLInputElement,
        label: string,
        commit: () => void,
        isIdeal = false,
    ) => {
        const slider = document.createElement('input');
        slider.type = 'range';
        slider.className = 'reachability-tools__slider';
        slider.min = isIdeal ? '0' : '10';
        slider.max = '1000';
        slider.step = isIdeal ? '1' : '10';
        slider.setAttribute('aria-label', `${label} slider`);
        const sync = () => {
            if (isIdeal) {
                slider.value = String(
                    clampIdealRange(distanceToKm(Number(input.value))),
                );
            } else {
                slider.value = String(
                    Math.min(
                        1000,
                        Math.max(
                            10,
                            Math.round(distanceToKm(Number(input.value)) / 10) *
                                10,
                        ),
                    ),
                );
            }
            slider.setAttribute(
                'aria-valuetext',
                displayDistance(Number(slider.value)),
            );
        };
        sync();
        slider.addEventListener('input', () => {
            if (isIdeal && Number(slider.value) > idealRangeMax()) {
                slider.value = String(currentIdealRangeKm);
                return;
            }
            input.value = String(distanceValue(Number(slider.value)));
            commit();
            sync();
        });
        input.addEventListener('input', sync);
        input.addEventListener('change', sync);
        const row = document.createElement('div');
        row.className = 'reachability-tools__slider-row';
        row.append(slider, input);
        return row;
    };
    const rangeRow = makeSlider(rangeInput, 'Max range', commitRangeInput);
    const idealRangeRow = makeSlider(
        idealRangeInput,
        'Ideal range',
        commitIdealRangeInput,
        true,
    );

    const commitMaxDomainInput = () => {
        const enteredMaxDomain = Number(maxDomainInput.value);
        if (
            maxDomainInput.value.trim() === '' ||
            !Number.isFinite(enteredMaxDomain) ||
            enteredMaxDomain <= 0
        ) {
            maxDomainInput.value = String(currentMaxDomain);
            return;
        }

        const nextMaxDomain = Math.max(1, Math.round(enteredMaxDomain));
        maxDomainInput.value = String(nextMaxDomain);
        if (nextMaxDomain === currentMaxDomain) return;

        currentMaxDomain = nextMaxDomain;
        updateSummary();
        const value = currentMaxDomain;
        queueChange('maxDomain', () => onMaxDomainChange(value));
    };

    maxDomainInput.addEventListener('change', commitMaxDomainInput);
    maxDomainInput.addEventListener('blur', commitMaxDomainInput);

    const advancedSettings = document.createElement('details');
    advancedSettings.className = 'reachability-tools__advanced';

    const advancedSettingsSummary = document.createElement('summary');
    advancedSettingsSummary.textContent = 'Advanced options';

    const advancedSettingsControls = document.createElement('div');
    advancedSettingsControls.className =
        'reachability-tools__advanced-controls';
    advancedSettingsControls.append(maxDomainLabel, maxDomainInput);
    advancedSettings.append(advancedSettingsSummary, advancedSettingsControls);

    updateRadius(true);
    updateIdealRangeRadius(true);
    idealRangeRatio = currentIdealRangeKm / currentRangeKm;
    idealRangeInput.value = String(distanceValue(currentIdealRangeKm));
    idealRangeInput.dispatchEvent(new Event('input'));
    updateSummary();
    ready = true;
    const applyButton = document.createElement('button');
    applyButton.type = 'button';
    applyButton.className = 'reachability-tools__apply';
    applyButton.textContent = 'Apply';
    applyButton.addEventListener('click', () => {
        applyPending();
    });
    tools.append(
        unitLabel,
        rangeLabel,
        rangeRow,
        idealRangeLabel,
        idealRangeRow,
        minimumFilters,
        includeFerriesLabel,
        networkPicker,
        advancedSettings,
        applyButton,
    );

    const panel = registerControlPanel(() => setMenuOpen(false));
    const setMenuOpen = (isOpen: boolean) => {
        if (isOpen) panel.open();
        else panel.close();
        const wasOpen = !menu.hidden;
        menu.hidden = !isOpen;
        if (wasOpen && !isOpen) applyPending();
        toggle.setAttribute('aria-expanded', String(isOpen));
        updateSummary();
    };

    toggle.addEventListener('click', () => {
        setMenuOpen(menu.hidden === true);
    });

    document.addEventListener('pointerdown', (event) => {
        if (!filter.contains(event.target as Node)) setMenuOpen(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !menu.hidden) {
            setMenuOpen(false);
            toggle.focus();
        }
    });

    menu.append(tools);
    filter.append(toggle, menu);
    document.body.append(filter);
    return filter;
}
