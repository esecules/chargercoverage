export function readLayerPreferences(search: string, cookies: string) {
    const params = new URLSearchParams(search);
    const saved = new URLSearchParams(cookies.split(/;\s*/).join('&'));
    const basemap = params.get('basemap') ?? saved.get('basemap');
    const readLayer = (name: string) => {
        const value = params.get(name) ?? saved.get(name);
        return value === 'false' ? false : true;
    };
    return {
        basemap:
            basemap && ['street', 'dark', 'light'].includes(basemap)
                ? basemap
                : 'street',
        area: readLayer('area'),
        roads: readLayer('roads'),
        highlightStations: readLayer('highlightStations'),
    };
}

export function saveLayerPreference(name: string, value: string) {
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
