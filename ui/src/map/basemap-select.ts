export function createBasemapSelect(
    onChange: (style: string) => void,
    initialStyle = 'street',
) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'basemap-picker';
    const legend = document.createElement('legend');
    legend.textContent = 'Base map';
    fieldset.append(legend);
    const choices = document.createElement('div');
    choices.className = 'basemap-picker__choices';
    for (const style of ['street', 'dark', 'light']) {
        const label = document.createElement('label');
        label.className = 'basemap-picker__choice';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'basemap';
        input.value = style;
        input.checked = style === initialStyle;
        input.addEventListener('change', () => {
            if (input.checked) onChange(style);
        });
        const image = document.createElement('img');
        image.src = `/img/${style}.webp`;
        image.alt = '';
        const text = document.createElement('span');
        text.textContent = style[0].toUpperCase() + style.slice(1);
        label.append(input, image, text);
        choices.append(label);
    }
    fieldset.append(choices);
    return fieldset;
}
