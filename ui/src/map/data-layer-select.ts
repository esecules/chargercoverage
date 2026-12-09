export type DataLayer = 'area' | 'roads';

export function createDataLayerSelect(
    onChange: (layer: DataLayer, checked: boolean) => void,
    initialLayers: Record<DataLayer, boolean> = {area: true, roads: false},
) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'basemap-picker';
    const legend = document.createElement('legend');
    legend.textContent = 'Data layers';
    fieldset.append(legend);
    const choices = document.createElement('div');
    choices.className = 'basemap-picker__choices';
    for (const layer of ['area', 'roads'] as const) {
        const label = document.createElement('label');
        label.className = 'basemap-picker__choice';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = layer;
        input.checked = initialLayers[layer];
        input.addEventListener('change', () => onChange(layer, input.checked));
        const image = document.createElement('img');
        image.src = `/img/${layer}_example.jpg`;
        image.alt = '';
        const text = document.createElement('span');
        text.textContent = layer === 'area' ? 'Area' : 'Roads';
        label.append(input, image, text);
        choices.append(label);
    }
    fieldset.append(choices);
    return fieldset;
}
