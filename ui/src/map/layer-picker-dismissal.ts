export function bindLayerPickerDismissal(
    document: Document,
    root: HTMLElement,
    isOpen: () => boolean,
    close: () => void,
    focusToggle: () => void,
) {
    document.addEventListener('pointerdown', (event) => {
        if (isOpen() && !root.contains(event.target as Node)) close();
    });
    document.addEventListener('keydown', (event) => {
        if (isOpen() && event.key === 'Escape') {
            close();
            focusToggle();
        }
    });
}
