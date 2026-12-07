import {getResolution, latLngToCell} from 'h3-js';
import type {ReachabilityCell} from '../types/reachability';

export function cellMenuOptions(
    cell: ReachabilityCell | null,
    pin: [number, number] | null,
    onPin: boolean,
    hasStationReachability: boolean,
    region: string | undefined = cell?.cell,
) {
    return {
        showStations: cell != null,
        showStationReachability:
            cell != null && cell.own_sum > 0 && hasStationReachability,
        removeSearchPin:
            pin != null &&
            (region != null
                ? latLngToCell(pin[1], pin[0], getResolution(region)) === region
                : onPin),
    };
}
