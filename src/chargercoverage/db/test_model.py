import h3

from chargercoverage.db.model import (
    EvseLevelCount,
    H3Count,
    NetworkInfo,
    NetworkStateCount,
)


def test_describe_uses_plain_language_and_aggregates_station_counts():
    parent = h3.latlng_to_cell(40, -75, 4)
    children = list(h3.cell_to_children(parent, 5))
    info = NetworkInfo(
        "Example",
        [NetworkStateCount(2, "PA", "US"), NetworkStateCount(1, "PA", "US")],
        EvseLevelCount(5, 1, 0),
        [H3Count(2, children[0]), H3Count(1, children[1])],
    )
    description = info.describe()
    assert "regional network" in description
    assert "3 stations in Pennsylvania, United States" in description
    assert "somewhat spread out" in description
    assert "Most of its chargers are DC fast chargers" in description
    assert "H3" not in description


def test_describe_mixed_chargers_and_missing_density():
    info = NetworkInfo(
        "Example",
        [NetworkStateCount(1, str(i), "US") for i in range(10)],
        EvseLevelCount(1, 1, 0),
        [],
    )
    description = info.describe()
    assert "national network" in description
    assert "10 states and provinces" in description
    assert "mix of DC fast chargers and AC chargers" in description
    assert "spread out is unavailable" in description


def test_describe_international_and_missing_data():
    info = NetworkInfo(
        "Example",
        [NetworkStateCount(1, "ON", "CA"), NetworkStateCount(1, "NY", "US")],
        EvseLevelCount(0, 0, 0),
        [],
    )
    assert "international network" in info.describe()
    assert "1 station in Ontario, Canada" in info.describe()
    assert "1 station in New York, United States" in info.describe()
    assert "charging speeds is unavailable" in info.describe()
    assert (
        "no location information available"
        in NetworkInfo("Empty", [], EvseLevelCount(0, 0, 0), []).describe()
    )


def test_describe_uses_country_specific_subdivisions_and_preserves_unknown_values():
    info = NetworkInfo(
        "Example",
        [
            NetworkStateCount(1, "CA", "US"),
            NetworkStateCount(1, "CA", "CA"),
            NetworkStateCount(1, "ZZ", "XX"),
            NetworkStateCount(1, "", "US"),
        ],
        EvseLevelCount(0, 0, 0),
        [],
    )
    description = info.describe()
    assert "1 station in California, United States" in description
    assert "1 station in CA, Canada" in description
    assert "1 station in ZZ, XX" in description
    assert "1 station in United States" in description
