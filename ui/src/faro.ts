import {
    initializeFaro,
    getWebInstrumentations,
    type Faro,
} from '@grafana/faro-web-sdk';
import {TracingInstrumentation} from '@grafana/faro-web-tracing';
import {getConsent, getGeoConsent, showConsentBanner} from './cookie-consent';

const url = process.env.NEXT_PUBLIC_FARO_URL;

export let faro: Faro | undefined;

function start() {
    if (!url || faro) return;
    faro = initializeFaro({
        url,
        app: {
            name: 'chargercoverage-ui',
            version: '1.0.0',
            environment: process.env.NODE_ENV,
        },
        instrumentations: [
            ...getWebInstrumentations(),
            new TracingInstrumentation(),
        ],
        sessionTracking: {
            session: {
                attributes: {
                    geolocation: getGeoConsent() ? 'enabled' : 'disabled',
                },
            },
        },
    });
}

if (getConsent() === 'granted') {
    start();
} else if (getConsent() === null) {
    showConsentBanner((granted) => {
        if (granted) start();
    });
}
