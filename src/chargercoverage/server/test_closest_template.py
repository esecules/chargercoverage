from urllib.parse import urlencode

import pytest
from starlette.requests import Request

from chargercoverage.server.routes import create_app, closest_template_request_handler


@pytest.mark.parametrize(
    ("networks", "prefix"),
    [
        (None, ""),
        ("", ""),
        ("Tesla,ChargePoint", ""),
        ("Tesla", "Tesla "),
        ("<script>", "&lt;script&gt; "),
    ],
)
def test_closest_template(source_templates, networks, prefix):
    query = urlencode({"networks": networks}) if networks is not None else ""
    request = Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/closest.html",
            "query_string": query.encode(),
            "headers": [],
        }
    )

    response = closest_template_request_handler(request)
    html = response.body.decode()

    assert f'<title data-next-head="">{prefix}Closest Charging</title>' in html
    assert (
        f"<h1>Charger Coverage - Distance to Closest {prefix}EV Charger Map</h1>"
        in html
    )
    assert f"distance to the nearest {prefix}EV charging station" in html
    assert 'id="__NEXT_DATA__"' in html


def test_closest_route_precedes_static_mount(tmp_path):
    app = create_app(tmp_path)
    route = next(route for route in app.routes if route.path == "/closest.html")
    assert route.endpoint is closest_template_request_handler
    assert app.routes.index(route) < next(
        i for i, route in enumerate(app.routes) if route.path == ""
    )
