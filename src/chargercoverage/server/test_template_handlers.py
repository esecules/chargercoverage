from urllib.parse import urlencode

import pytest
from starlette.requests import Request

from chargercoverage.db.model import EvseLevelCount, NetworkInfo, NetworkStateCount
from chargercoverage.server import routes


@pytest.mark.parametrize(
    ("handler", "title"),
    [
        (routes.closest_template_request_handler, "Closest Charging"),
        (routes.reachability_template_request_handler, "Charging Coverage"),
    ],
)
def test_network_path_takes_precedence_over_query(source_templates, handler, title):
    request = Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/network/Tesla/map.html",
            "path_params": {"network": "Tesla"},
            "query_string": b"networks=ChargePoint",
            "headers": [],
        }
    )

    response = handler(request)

    assert f'<title data-next-head="">Tesla {title}</title>' in response.body.decode()


@pytest.mark.parametrize(
    "handler",
    [
        routes.closest_template_request_handler,
        routes.reachability_template_request_handler,
    ],
)
@pytest.mark.parametrize("network", ["A & B", None, "Tesla,ChargePoint"])
def test_network_summary(source_templates, monkeypatch, handler, network):
    calls = []

    def get_info(name):
        calls.append(name)
        return NetworkInfo(
            name, [NetworkStateCount(2, "CA", "US")], EvseLevelCount(3, 0, 0), []
        )

    monkeypatch.setattr(routes.db, "get_network_info", get_info)
    request = Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/closest.html",
            "query_string": (
                urlencode({"networks": network}).encode() if network else b""
            ),
            "headers": [],
        }
    )
    html = handler(request).body.decode()

    if network == "A & B":
        assert calls == [network]
        assert "A &amp; B is a regional network" in html
        assert "2 stations in California, United States" in html
        assert "Most of its chargers are DC fast chargers" in html
        assert '<div class="seo-static"><h1>' in html
        assert "Filter by network, plug type and vehicle" in html
        assert '</p><p class="network-summary">A &amp; B is a regional network' in html
        assert html.count("A &amp; B is a regional network") == 1
    else:
        assert calls == []
        assert "<h2>About " not in html
        assert "Filter by network, plug type and vehicle" in html


@pytest.mark.parametrize("networks", [[], [("Tesla", 5), ("A & B", 2)]])
def test_index_template(source_templates, monkeypatch, networks):
    monkeypatch.setattr(routes.db, "get_station_networks", lambda: networks)
    request = Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/",
            "query_string": b"",
            "headers": [],
        }
    )

    response = routes.index_template_request_handler(request)
    html = response.body.decode()

    assert "Can you go there in an EV?" in html
    links = [
        f'<li><a href="/network/{encoded}/reachability.html">{network}</a></li>'
        for encoded, network in (("A%20%26%20B", "A &amp; B"), ("Tesla", "Tesla"))
    ]
    if networks:
        assert all(link in html for link in links)
        assert html.index(links[0]) < html.index(links[1])
    else:
        assert '<li><a href="/network/' not in html
