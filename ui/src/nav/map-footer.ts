export function mapFooter(): HTMLElement {
    let footer = document.querySelector<HTMLElement>('.map-footer');
    if (!footer) {
        footer = document.createElement('div');
        footer.className = 'map-footer';
        document.body.append(footer);
    }
    return footer;
}
