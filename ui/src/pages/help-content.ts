export class HelpSection {
    constructor(
        public readonly image: string,
        public readonly imageAlt: string,
        public readonly paragraphs: string[],
    ) {}
}

export class HelpContent {
    constructor(
        public readonly title: string,
        public readonly sections: HelpSection[],
    ) {}
}

export const reachabilityHelp = new HelpContent('Charging reachability', [
    new HelpSection('/img/reachability_map.jpg', 'Charging reachability map', [
        'This map shows the reach of the charging network as if it were a cellular network map. It is colored by the number of chargers that reach each cell. It highlights how easy it is to get to a location from the charging network.',
        'However, it does not take into account the direction you may approach from. For instance, a given location may be very reachable from the east, but not from the west.',
    ]),
]);

export const closestHelp = new HelpContent('Distance to closest charger', [
    new HelpSection(
        '/img/closest_charging_map.jpg',
        'Distance to closest charger map',
        [
            'This map is colored based on the distance to the nearest charging station. Higher intensity color means you are closer to a charger. It has all the same features as the reachability map, but it just puts emphasis on how close you are to charging rather than how dense the charging infrastructure is.',
        ],
    ),
]);
