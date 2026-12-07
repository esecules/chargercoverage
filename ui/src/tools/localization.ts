export function displayDistance(kmDistance: number) {
    return `${distanceValue(kmDistance)} ${distanceUnit()}`;
}

export function distanceValue(kmDistance: number) {
    return usesMiles()
        ? Math.round(kmDistance * 0.621371 * 10) / 10
        : kmDistance;
}

export function distanceUnit() {
    return usesMiles() ? 'mi' : 'km';
}

export function distanceToKm(value: number) {
    return Math.round(usesMiles() ? value / 0.621371 : value);
}

const UNIT_KEY = 'distance-unit';
let unitOverride: 'mi' | 'km' | undefined;

export function setDistanceUnit(unit: 'mi' | 'km') {
    unitOverride = unit;
    try {
        localStorage.setItem(UNIT_KEY, unit);
    } catch {
        // Keep the preference for this page when storage is unavailable.
    }
}

function usesMiles() {
    if (unitOverride) return unitOverride === 'mi';
    try {
        const stored = localStorage.getItem(UNIT_KEY);
        if (stored === 'mi' || stored === 'km') return stored === 'mi';
    } catch {
        // Storage may be unavailable in private browsing.
    }
    return false;
}
