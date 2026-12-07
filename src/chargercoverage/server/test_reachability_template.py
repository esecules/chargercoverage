from urllib.parse import urlencode

import pytest
from starlette.requests import Request

from chargercoverage.server.routes import reachability_template_request_handler


@pytest.mark.parametrize(
    ("networks", "title", "heading"),
    [
        (None, "Charging Coverage", "EV Charging Reachability Map"),
        ("", "Charging Coverage", "EV Charging Reachability Map"),
        ("Tesla,ChargePoint", "Charging Coverage", "EV Charging Reachability Map"),
        ("Tesla", "Tesla Charging Coverage", "Tesla EV Charging Reachability Map"),
        (
            "<script>",
            "&lt;script&gt; Charging Coverage",
            "&lt;script&gt; EV Charging Reachability Map",
        ),
    ],
)
def test_reachability_template(source_templates, networks, title, heading):
    query = urlencode({"networks": networks}) if networks is not None else ""
    request = Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/reachability.html",
            "query_string": query.encode(),
            "headers": [],
        }
    )

    response = reachability_template_request_handler(request)
    html = response.body.decode()

    assert f'<title data-next-head="">{title}</title>' in html
    assert f"<h1>Charger Coverage - {heading}</h1>" in html
    assert 'id="__NEXT_DATA__"' in html
