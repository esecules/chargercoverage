interface StationNetwork {
    network: string;
    count: number;
}

interface NetworkPickerOptions {
    id: string;
    initialSelected?: string[];
    onChange: (networks: string[]) => void;
}

const NETWORKS_URL = '/data/api/v1/station/networks';
const MAX_SUGGESTIONS = 50;

const scoreMatch = (name: string, query: string): number | null => {
    if (query === '') return 0;
    const lowerName = name.toLowerCase();
    if (lowerName === query) return 0;
    if (lowerName.startsWith(query)) return 1;
    const wordStart = lowerName
        .split(/[\s\-_.,/]+/)
        .some((word) => word.startsWith(query));
    if (wordStart) return 2;
    const index = lowerName.indexOf(query);
    if (index >= 0) return 3 + index / 1000;

    let position = 0;
    let gaps = 0;
    for (const char of query) {
        const found = lowerName.indexOf(char, position);
        if (found < 0) return null;
        gaps += found - position;
        position = found + 1;
    }
    return 10 + gaps / 1000;
};

export function createNetworkPicker({
    id,
    initialSelected = [],
    onChange,
}: NetworkPickerOptions) {
    const root = document.createElement('div');
    root.className = 'network-picker';

    const label = document.createElement('label');
    label.className = 'reachability-tools__label';
    label.htmlFor = `${id}-input`;
    label.textContent = 'Networks (none selected = all)';

    const controls = document.createElement('div');
    controls.className = 'network-picker__controls';

    const input = document.createElement('input');
    input.className = 'reachability-tools__input network-picker__input';
    input.id = `${id}-input`;
    input.type = 'text';
    input.autocomplete = 'off';
    input.placeholder = 'Loading networks…';
    input.disabled = true;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', `${id}-list`);

    const addAll = document.createElement('button');
    addAll.type = 'button';
    addAll.className = 'network-picker__button';
    addAll.textContent = 'Add all';
    addAll.disabled = true;

    const clearAll = document.createElement('button');
    clearAll.type = 'button';
    clearAll.className = 'network-picker__button';
    clearAll.textContent = 'Clear';
    clearAll.disabled = true;

    controls.append(input, addAll, clearAll);

    const list = document.createElement('ul');
    list.className = 'network-picker__list';
    list.id = `${id}-list`;
    list.setAttribute('role', 'listbox');
    list.hidden = true;

    const chips = document.createElement('ul');
    chips.className = 'network-picker__chips';
    chips.setAttribute('aria-label', 'Selected networks');

    root.append(label, controls, list, chips);

    let available: StationNetwork[] = [];
    const selected: string[] = [...initialSelected];
    let suggestions: StationNetwork[] = [];
    let activeIndex = 0;

    const notify = () => onChange([...selected]);

    const renderChips = () => {
        chips.replaceChildren();
        selected.forEach((network) => {
            const chip = document.createElement('li');
            chip.className = 'network-picker__chip';

            const text = document.createElement('span');
            text.textContent = network;

            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'network-picker__remove';
            remove.textContent = '×';
            remove.setAttribute('aria-label', `Remove ${network}`);
            remove.addEventListener('click', () => removeNetwork(network));

            chip.append(text, remove);
            chips.append(chip);
        });
        clearAll.disabled = selected.length === 0;
        addAll.disabled =
            available.length === 0 ||
            available.every(({network}) => selected.includes(network));
    };

    const closeList = () => {
        list.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
    };

    const renderList = () => {
        const query = input.value.trim().toLowerCase();
        suggestions = available
            .filter(({network}) => !selected.includes(network))
            .map((entry) => ({entry, score: scoreMatch(entry.network, query)}))
            .filter(
                (item): item is {entry: StationNetwork; score: number} =>
                    item.score !== null,
            )
            .sort(
                (a, b) =>
                    a.score - b.score ||
                    b.entry.count - a.entry.count ||
                    a.entry.network.localeCompare(b.entry.network),
            )
            .slice(0, MAX_SUGGESTIONS)
            .map(({entry}) => entry);
        activeIndex = Math.min(
            activeIndex,
            Math.max(0, suggestions.length - 1),
        );

        list.replaceChildren();
        if (suggestions.length === 0) {
            const empty = document.createElement('li');
            empty.className = 'network-picker__empty';
            empty.textContent = 'No matching networks';
            list.append(empty);
        }
        suggestions.forEach((entry, index) => {
            const item = document.createElement('li');
            item.className = 'network-picker__option';
            item.id = `${id}-option-${index}`;
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', String(index === activeIndex));
            if (index === activeIndex)
                item.classList.add('network-picker__option--active');
            item.textContent = `${entry.network} (${entry.count})`;
            item.addEventListener('pointerdown', (event) => {
                event.preventDefault();
                addNetwork(entry.network);
            });
            list.append(item);
        });
        list.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        if (suggestions.length > 0) {
            input.setAttribute(
                'aria-activedescendant',
                `${id}-option-${activeIndex}`,
            );
            list.children[activeIndex]?.scrollIntoView({block: 'nearest'});
        }
    };

    function addNetwork(network: string) {
        if (!selected.includes(network)) {
            selected.push(network);
            notify();
        }
        input.value = '';
        activeIndex = 0;
        renderChips();
        renderList();
        input.focus();
    }

    function removeNetwork(network: string) {
        const index = selected.indexOf(network);
        if (index < 0) return;
        selected.splice(index, 1);
        renderChips();
        if (!list.hidden) renderList();
        notify();
    }

    input.addEventListener('input', () => {
        activeIndex = 0;
        renderList();
    });
    input.addEventListener('focus', renderList);
    input.addEventListener('blur', closeList);
    input.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (list.hidden) {
                renderList();
                return;
            }
            if (suggestions.length === 0) return;
            const step = event.key === 'ArrowDown' ? 1 : -1;
            activeIndex =
                (activeIndex + step + suggestions.length) % suggestions.length;
            renderList();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const choice = suggestions[activeIndex];
            if (!list.hidden && choice) addNetwork(choice.network);
            else renderList();
        } else if (event.key === 'Escape' && !list.hidden) {
            event.stopPropagation();
            closeList();
        } else if (
            event.key === 'Backspace' &&
            input.value === '' &&
            selected.length > 0
        ) {
            removeNetwork(selected[selected.length - 1]);
        }
    });

    addAll.addEventListener('click', () => {
        available.forEach(({network}) => {
            if (!selected.includes(network)) selected.push(network);
        });
        input.value = '';
        renderChips();
        if (!list.hidden) renderList();
        notify();
    });

    clearAll.addEventListener('click', () => {
        selected.length = 0;
        renderChips();
        if (!list.hidden) renderList();
        notify();
    });

    renderChips();

    fetch(NETWORKS_URL)
        .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json() as Promise<StationNetwork[]>;
        })
        .then((networks) => {
            available = networks.filter(
                (entry) => entry.network != null && entry.network !== '',
            );
            input.disabled = false;
            input.placeholder = 'Type to search networks';
            renderChips();
        })
        .catch((error) => {
            console.error('Failed to load station networks', error);
            input.placeholder = 'Could not load networks';
        });

    return root;
}
