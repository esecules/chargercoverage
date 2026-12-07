const KEY = 'cookie-consent';

export function getConsent(): 'granted' | 'denied' | null {
    try {
        const v = localStorage.getItem(KEY);
        return v === 'granted' || v === 'denied' ? v : null;
    } catch {
        return null;
    }
}

const GEO_KEY = 'geolocation-consent';

export function getGeoConsent(): boolean {
    try {
        return localStorage.getItem(GEO_KEY) !== 'denied';
    } catch {
        return true;
    }
}

export function showConsentBanner(onChoice: (granted: boolean) => void) {
    const mount = () => {
        const banner = document.createElement('div');
        banner.setAttribute('role', 'dialog');
        banner.setAttribute('aria-label', 'Cookie consent');
        banner.style.cssText =
            'position:fixed;left:0;right:0;bottom:0;z-index:10000;background:#222;color:#fff;' +
            'padding:12px 16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;' +
            'font:14px sans-serif;box-shadow:0 -2px 8px rgba(0,0,0,.3)';
        const text = document.createElement('span');
        text.textContent =
            'This site uses cookies and similar storage to measure and improve website performance.';
        banner.appendChild(text);
        const label = document.createElement('label');
        label.style.cssText = 'flex-basis:100%;text-align:center';
        const geo = document.createElement('input');
        geo.type = 'checkbox';
        geo.checked = true;
        label.appendChild(geo);
        label.append(
            ' Allow IP address-based geolocation for site performance optimization',
        );
        banner.appendChild(label);
        const choose = (granted: boolean) => {
            try {
                localStorage.setItem(
                    GEO_KEY,
                    geo.checked ? 'granted' : 'denied',
                );
                localStorage.setItem(KEY, granted ? 'granted' : 'denied');
            } catch {
                /* storage unavailable */
            }
            banner.remove();
            onChoice(granted);
        };
        for (const [name, granted] of [
            ['Accept', true],
            ['Decline All', false],
        ] as const) {
            const b = document.createElement('button');
            b.textContent = name;
            b.style.cssText =
                'padding:6px 14px;cursor:pointer;border:1px solid #fff;border-radius:4px;' +
                (granted
                    ? 'background:#fff;color:#222'
                    : 'background:transparent;color:#fff');
            b.addEventListener('click', () => choose(granted));
            banner.appendChild(b);
        }
        document.body.appendChild(banner);
    };
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount);
}
