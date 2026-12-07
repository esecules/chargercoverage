import '../faro';
import {renderMap} from '../map/render-map';
import {CoveragePage} from './coverage-page';
import {closestHelp} from './help-content';

class ClosestPage extends CoveragePage {
    protected readonly title = 'Closest Charger';
    protected readonly description =
        'Distance to the nearest charger from each area';
    protected readonly help = closestHelp;

    protected createMap() {
        return renderMap(
            (cell, radiusKm) =>
                `/data/api/v1/cell/${cell}/stations?${this.createQuery(radiusKm)}`,
            'min',
        );
    }
}

new ClosestPage().mount();
