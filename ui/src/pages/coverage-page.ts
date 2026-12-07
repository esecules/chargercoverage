import {mountPageTitle} from '../nav/page-title';
import {mountLegend} from '../nav/legend';
import {mountPageNav} from '../nav/page-nav';
import {renderMap} from '../map/render-map';
import {
    mountReachabilityTools,
    type ReachabilityMinimumFilters,
} from '../tools/reachability-tools';
import {defaultDcMinimum, networksFromUrl} from './network-params';
import type {HelpContent} from './help-content';

export abstract class CoveragePage {
    protected readonly urlParams = new URLSearchParams(window.location.search);
    protected currentMinimumFilters: ReachabilityMinimumFilters = {
        dc_min: this.readInt(
            'dc_min',
            defaultDcMinimum(window.location.pathname),
            0,
        ),
        l2_min: this.readInt('l2_min', 0, 0),
        l1_min: this.readInt('l1_min', 0, 0),
    };
    protected currentRadiusKm: number | null = null;
    protected currentIdealRangeKm: number | null = null;
    protected currentMaxDomain = this.readInt('max_domain', 50, 1);
    protected currentIncludeFerries = ['true', '1'].includes(
        (this.urlParams.get('include_ferry') ?? 'true').toLowerCase(),
    );
    protected currentNetworks = networksFromUrl(
        window.location.pathname,
        window.location.search,
    );
    protected map!: ReturnType<typeof renderMap>;
    private urlReady = false;

    protected abstract readonly title: string;
    protected abstract readonly description: string;
    protected abstract readonly help: HelpContent;
    protected abstract createMap(): ReturnType<typeof renderMap>;

    protected onMaxDomainChange(maxDomain: number): void {
        this.currentMaxDomain = maxDomain;
        this.map.setMaxDomain(maxDomain);
        this.syncUrl();
    }

    protected onIdealRangeChange(idealRangeKm: number): void {
        this.currentIdealRangeKm = idealRangeKm;
        this.map.setIdealRange(idealRangeKm);
        this.syncUrl();
    }

    protected initializeMap(): void {
        if (this.currentMaxDomain !== 50)
            this.map.setMaxDomain(this.currentMaxDomain);
    }

    protected initialIdealRange(): number | undefined {
        return this.urlParams.has('ideal_km')
            ? this.readInt('ideal_km', 169, 0)
            : undefined;
    }

    protected initialMaxDomain(): number | undefined {
        return this.currentMaxDomain;
    }

    protected readInt(name: string, fallback: number, min: number): number {
        const raw = this.urlParams.get(name);
        if (raw === null || raw.trim() === '') return fallback;
        const value = Number(raw);
        return Number.isFinite(value) && value >= min
            ? Math.round(value)
            : fallback;
    }

    protected createQuery(radiusKm: number): string {
        return new URLSearchParams({
            km_limit: String(radiusKm),
            dc_min: String(this.currentMinimumFilters.dc_min),
            l2_min: String(this.currentMinimumFilters.l2_min),
            l1_min: String(this.currentMinimumFilters.l1_min),
            include_ferry: String(this.currentIncludeFerries),
            networks: this.currentNetworks,
        }).toString();
    }

    protected createUrlQuery(radiusKm: number): string {
        return new URLSearchParams({
            km_limit: String(radiusKm),
            ideal_km: String(this.currentIdealRangeKm ?? ''),
            dc_min: String(this.currentMinimumFilters.dc_min),
            l2_min: String(this.currentMinimumFilters.l2_min),
            l1_min: String(this.currentMinimumFilters.l1_min),
            include_ferry: String(this.currentIncludeFerries),
            networks: this.currentNetworks,
            max_domain: String(this.currentMaxDomain),
        }).toString();
    }

    protected syncUrl(): void {
        if (this.currentRadiusKm == null) return;
        const params = this.createUrlQuery(this.currentRadiusKm);
        if (params === window.location.search.replace(/^\?/, '')) return;
        const url = `${window.location.pathname}?${params}`;
        if (this.urlReady) window.history.pushState(null, '', url);
        else window.history.replaceState(null, '', url);
    }

    private updateData(): void {
        if (this.currentRadiusKm == null) return;
        this.map.setDataUrl(
            `/data/api/v1/reachability?${this.createQuery(this.currentRadiusKm)}`,
            this.currentRadiusKm,
        );
        this.syncUrl();
    }

    mount(): void {
        window.addEventListener('popstate', () => window.location.reload());
        this.map = this.createMap();
        mountPageNav(this.help);
        mountPageTitle(this.title, this.description);
        mountLegend();
        mountReachabilityTools({
            initialRangeKm: this.readInt('km_limit', 500, 1),
            initialIdealRangeKm: this.initialIdealRange(),
            initialMinimumFilters: {...this.currentMinimumFilters},
            initialIncludeFerries: this.currentIncludeFerries,
            initialNetworks: this.currentNetworks
                ? this.currentNetworks.split(',')
                : [],
            initialMaxDomain: this.initialMaxDomain(),
            onRadiusChange: (radiusKm) => {
                this.currentRadiusKm = radiusKm;
                this.updateData();
            },
            onMaxDomainChange: (maxDomain) => this.onMaxDomainChange(maxDomain),
            onIdealRangeChange: (idealRangeKm) =>
                this.onIdealRangeChange(idealRangeKm),
            onMinimumFiltersChange: (filters) => {
                this.currentMinimumFilters = filters;
                this.updateData();
            },
            onIncludeFerriesChange: (includeFerries) => {
                this.currentIncludeFerries = includeFerries;
                this.updateData();
            },
            onNetworksChange: (networks) => {
                this.currentNetworks = networks;
                this.updateData();
            },
        });
        this.initializeMap();
        this.syncUrl();
        this.urlReady = true;
    }
}
