from urllib.parse import parse_qs, quote, urlsplit
from xml.etree import ElementTree

import pytest
from starlette.requests import Request

from chargercoverage.server import routes


@pytest.mark.parametrize("networks", [[], [("Tesla", 5), ("A & B / É", 2)]])
def test_sitemap_template(monkeypatch, source_templates, networks):
    monkeypatch.setattr(routes.db, "get_station_networks", lambda: networks)
    request = Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/sitemap.xml",
            "query_string": b"",
            "headers": [],
        }
    )

    response = routes.sitemap_template_request_handler(request)
    root = ElementTree.fromstring(response.body)
    locations = [
        node.text
        for node in root.findall(
            "{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc"
        )
    ]

    assert response.media_type == "application/xml"
    assert locations[:3] == [
        "https://chargercoverage.com/",
        "https://chargercoverage.com/reachability.html",
        "https://chargercoverage.com/closest.html",
    ]
    assert len(locations) == 3 + 2 * len(networks)
    for (network, _), reachability, closest in zip(
        networks, locations[3::2], locations[4::2]
    ):
        for location, path in [
            (reachability, f"/network/{quote(network, safe='')}/reachability.html"),
            (closest, f"/network/{quote(network, safe='')}/closest.html"),
        ]:
            parsed = urlsplit(location)
            assert parsed.path == path
            assert parse_qs(parsed.query) == {}


def test_sitemap_route_precedes_static_mount(tmp_path):
    app = routes.create_app(tmp_path)
    route = next(route for route in app.routes if route.path == "/sitemap.xml")
    assert route.endpoint is routes.sitemap_template_request_handler
    assert app.routes.index(route) < next(
        i for i, route in enumerate(app.routes) if route.path == ""
    )
