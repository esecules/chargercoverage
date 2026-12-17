export function mountMapAttribution(container: HTMLElement) {
    const attribution = document.createElement('aside');
    attribution.className = 'map-attribution';
    attribution.setAttribute('aria-label', 'Map attribution');
    attribution.innerHTML = `
        <div class="map-attribution__credits">
            <a href="https://www.maptoolkit.com/copyright/">© MapToolkit</a>
            <a href="https://openmaptiles.org/">© OpenMapTiles</a>
            <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
        </div>
        <details>
            <summary aria-label="Map information"><span aria-hidden="true">ⓘ</span></summary>
            <div class="map-attribution__details">
                <p>Charging station data: <a href="https://afdc.energy.gov/stations">U.S. Department of Energy Alternative Fuels Data Center</a></p>
                <p>Location search: <a href="https://photon.komoot.io/">Photon</a></p>
                <p>Mapping: <a href="https://deck.gl/">deck.gl</a> and <a href="https://h3geo.org/">H3</a></p>
            </div>
        </details>`;
    container.append(attribution);
}
