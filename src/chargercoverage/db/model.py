import h3
import pycountry


class NetworkStateCount:
    def __init__(self, count: int, state: str, country: str):
        self.count = count
        self.state = state
        self.country = country


class EvseLevelCount:
    def __init__(self, dc_count: int, l2_count: int, l1_count: int):
        self.dc_count = dc_count
        self.l2_count = l2_count
        self.l1_count = l1_count


class H3Count:
    def __init__(self, count: int, h3: str):
        self.count = count
        self.h3 = h3


class NetworkInfo:
    def __init__(
        self,
        network: str,
        state_counts: list[NetworkStateCount],
        evse_levels: EvseLevelCount,
        station_cells: list[H3Count],
    ):
        self.network = network
        self.state_counts = state_counts
        self.evse_levels = evse_levels
        self.station_cells = station_cells

    def __str__(self):
        return f"NetworkInfo(state_counts={self.state_counts}, evse_levels={self.evse_levels}, station_cells={self.station_cells})"

    def describe(self):
        locations = {}
        for item in self.state_counts:
            key = (item.state, item.country)
            locations[key] = locations.get(key, 0) + item.count

        countries = {country for _, country in locations if country}
        if locations:
            network_type = (
                "international"
                if len(countries) > 1
                else ("national" if len(locations) >= 10 else "regional")
            )
            if len(locations) < 10:
                entries = []
                for (state, country), count in sorted(
                    locations.items(), key=lambda item: (-item[1], str(item[0]))
                ):
                    country_info = (
                        pycountry.countries.get(alpha_2=country.upper())
                        if country and len(country) == 2
                        else None
                    )
                    subdivision = (
                        pycountry.subdivisions.get(
                            code=f"{country.upper()}-{state.upper()}"
                        )
                        if country_info and state and len(state) == 2
                        else None
                    )
                    state_name = subdivision.name if subdivision else state
                    country_name = country_info.name if country_info else country
                    place = (
                        ", ".join(part for part in (state_name, country_name) if part)
                        or "an unknown location"
                    )
                    entries.append(
                        f"{count} {'station' if count == 1 else 'stations'} in {place}"
                    )
                location_summary = ", ".join(entries)
            else:
                location_summary = f"{len(locations)} states and provinces"
            geography = f"is a {network_type} network, with {location_summary}"
        else:
            geography = "has no location information available"

        cells = {}
        for cell in self.station_cells:
            parent = h3.cell_to_parent(cell.h3, 4)
            cells[parent] = cells.get(parent, 0) + cell.count
        if cells:
            average = sum(cells.values()) / len(cells)
            if average >= 20:
                density = (
                    "Its stations tend to be heavily clustered in the areas it serves"
                )
            elif average >= 10:
                density = "Its stations tend to be clustered in the areas it serves"
            elif average >= 3:
                density = (
                    "Its stations are somewhat spread out across the areas it serves"
                )
            else:
                density = (
                    "Its stations tend to be spread out across the areas it serves"
                )
        else:
            density = "Information about how its stations are spread out is unavailable"

        levels = {
            "DC fast chargers": self.evse_levels.dc_count,
            "AC chargers": self.evse_levels.l2_count,
            "wall chargers": self.evse_levels.l1_count,
        }
        total = sum(levels.values())
        if not total:
            station_summary = "Information about charging speeds is unavailable"
        else:
            dominant = max(levels, key=levels.get)
            if levels[dominant] > total / 2:
                station_summary = f"Most of its chargers are {dominant}"
            else:
                station_summary = "It offers a mix of " + " and ".join(
                    level for level, count in levels.items() if count
                )
        return f"{self.network} {geography}. {density}. {station_summary}."
