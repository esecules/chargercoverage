import '../faro';
import {renderMap} from '../map/render-map';
import {CoveragePage} from './coverage-page';
import {reachabilityHelp} from './help-content';

class ReachabilityPage extends CoveragePage {
    protected readonly title = 'Reachability';
    protected readonly description =
        'How many charging stations reach each area';
    protected readonly help = reachabilityHelp;

    protected createMap() {
        return renderMap(
            (cell, radiusKm) =>
                `/data/api/v1/cell/${cell}/stations?${this.createQuery(radiusKm)}`,
            'sum_return',
            (cell, radiusKm) =>
                `/data/api/v1/station/${cell}/reachability?${this.createQuery(radiusKm)}`,
        );
    }
}

new ReachabilityPage().mount();
