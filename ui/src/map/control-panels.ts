let activePanel: (() => void) | undefined;

export function registerControlPanel(closePanel: () => void) {
    const close = () => {
        if (activePanel === closePanel) activePanel = undefined;
    };
    return {
        open() {
            if (activePanel === closePanel) return;
            const previous = activePanel;
            activePanel = closePanel;
            previous?.();
        },
        close,
        dispose: close,
    };
}
