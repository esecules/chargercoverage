import {mapFooter} from './map-footer';

export function mountLegend() {
    const legend = document.createElement('aside');
    legend.className = 'map-legend';
    legend.setAttribute('aria-label', 'Map legend');
    legend.hidden = true;
    const entries: [string[], string, string][] = [
        [
            [
                '#d3f2a3',
                '#97e196',
                '#6cc08b',
                '#4c9b82',
                '#217a79',
                '#105965',
                '#074050',
            ],
            'Green',
            'Easily reachable on a round trip from a charger',
        ],
        [
            [
                '#f3e0f7',
                '#e4c7f1',
                '#d1afe8',
                '#b998dd',
                '#9f82ce',
                '#826dba',
                '#63589f',
            ],
            'Purple',
            'Reachable on a round trip, but outside your ideal range',
        ],
        [
            [
                '#ffc6c4',
                '#f4a3a8',
                '#e38191',
                '#cc607d',
                '#ad466c',
                '#8b3058',
                '#672044',
            ],
            'Red',
            'Reachable one-way only; you must charge elsewhere before returning',
        ],
    ];
    const title = document.createElement('strong');
    title.textContent = 'Legend';
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'map-legend__close';
    dismiss.textContent = '×';
    dismiss.setAttribute('aria-label', 'Dismiss legend');
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'map-legend-restore';
    restore.textContent = 'Legend';
    dismiss.addEventListener('click', () => {
        legend.hidden = true;
        restore.hidden = false;
        restore.focus();
    });
    restore.addEventListener('click', () => {
        restore.hidden = true;
        legend.hidden = false;
        dismiss.focus();
    });
    legend.append(dismiss, title);
    for (const [color, name, text] of entries) {
        const row = document.createElement('div');
        row.className = 'map-legend__row';
        const swatch = document.createElement('span');
        swatch.className = 'map-legend__swatch';
        swatch.style.background = `linear-gradient(to right, ${color.join(', ')})`;
        row.append(swatch, `${name}: ${text}`);
        legend.append(row);
    }
    const credit = document.createElement('small');
    credit.textContent = 'Color scales: Light = low, dark = high.';
    legend.append(credit);
    mapFooter().append(legend, restore);
}
